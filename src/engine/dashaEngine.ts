/**
 * Kundalee Next v0.8 — Complete Multi-Dasha Engine
 *
 * Pure deterministic client-side TypeScript (ZERO AI API calls).
 * Does NOT modify any planetary position math in `suryaSiddhanta.ts`.
 *
 * Implements five complete classical Dasha systems with Vinay Jha's extensions:
 *  A. Vimshottari Dasha (120y — A23_Dasha120 + Mean Tithi/Solar/Savana + Lomasha Tara-Shift 1..9 + 4-level MD->AD->PD->SD)
 *  B. Kalachakra Dasha (A74_KCDmodule — all 16 9-sign sequences, Savya/Apasavya, Deha/Jeeva, Gati jumps, D1..D60 Varga support, MD->AD)
 *  C. Ashtottari Dasha (108y — 28-Nakshatra Abhijit Ardra-start scheme, applicability check, MD->AD->PD)
 *  D. Yogini Dasha (36y — 8-Yogini cycle from (JanmaNakshatra + 3) % 8, MD->AD->PD)
 *  E. Jaimini Chara Dasha (K.N. Rao / Parashari sign-based — 7 Chara Karakas AK..DK, direct/reverse 9th-sign rule, dual-lord Sco/Aqu, MD->AD)
 */

import {
  ChartCalculationResult,
  NAKSHATRA_LIST,
  PLANET_META,
  PlanetId,
  PlanetPosition,
  RASHI_NAMES,
  SuryaSiddhantaConfig,
  computeTrueSunMoonAtJD,
  dateToJulianDayUT,
  julianDayToDate,
  normalize360,
} from './suryaSiddhanta';
import { VargaId, computeVargaSign } from './vargas';

// ===========================================================================
// SHARED YEAR-LENGTH MODES & DATE UTILITIES
// ===========================================================================

export type MultiDashaYearMode = 'tithi' | 'true_tithi' | 'solar' | 'savana';

export const A74_SOLAR_YEAR_DAYS = 365.258756481481;
export const A74_TITHI_FACTOR = 1.03071093794626;
export const A74_MEAN_TITHI_YEAR_DAYS = A74_SOLAR_YEAR_DAYS / A74_TITHI_FACTOR; // ~354.37555 days
export const SAVANA_YEAR_DAYS = 360.0;
export const TRUE_TITHIS_PER_DAY = 1.01589579099426;

export interface YearModeConfig {
  id: MultiDashaYearMode;
  label: string;
  shortLabel: string;
  days: number;
  note: string;
}

export const MULTI_DASHA_YEAR_MODES: Record<MultiDashaYearMode, YearModeConfig> = {
  tithi: {
    id: 'tithi',
    label: 'Mean Tithi / Lunar (Vinay Jha)',
    shortLabel: 'Mean Tithi',
    days: A74_MEAN_TITHI_YEAR_DAYS,
    note: 'Exact A74 factor: 365.25875648 / 1.03071093794626 (~354.376d)',
  },
  true_tithi: {
    id: 'true_tithi',
    label: 'True Tithi (Exact modTrueTithi)',
    shortLabel: 'True Tithi',
    days: A74_MEAN_TITHI_YEAR_DAYS,
    note: 'Exact astronomical Surya Siddhanta True Tithi clock (360 True Tithis / Dasha year)',
  },
  solar: {
    id: 'solar',
    label: 'Surya Siddhanta Solar',
    shortLabel: 'Surya Solar',
    days: A74_SOLAR_YEAR_DAYS,
    note: 'Sidereal Surya Siddhanta solar year (365.25875648d)',
  },
  savana: {
    id: 'savana',
    label: '360-Day Savana',
    shortLabel: '360d Savana',
    days: SAVANA_YEAR_DAYS,
    note: 'Classical 360 civil-day Savana year',
  },
};

export function getYearLengthDays(mode: MultiDashaYearMode): number {
  return MULTI_DASHA_YEAR_MODES[mode].days;
}

/**
 * Exact astronomical True-Tithi root-finder (Vinay Jha modTrueTithi).
 * Solves for the exact Julian Day UT when (Moon - Sun) / 12 has advanced by `deltaTithis`
 * from `birthTithi` at `birthJDUT` (precision < 1e-8 tithis).
 */
export function solveTrueTithiJD(
  birthJDUT: number,
  birthTithi: number,
  deltaTithis: number,
  config: SuryaSiddhantaConfig
): number {
  if (Math.abs(deltaTithis) < 1e-12) return birthJDUT;
  const target = (((birthTithi + deltaTithis) % 30) + 30) % 30;
  let jd = birthJDUT + deltaTithis / TRUE_TITHIS_PER_DAY;

  for (let i = 0; i < 80; i++) {
    const { sunLon, moonLon } = computeTrueSunMoonAtJD(jd, config);
    const t = normalize360(moonLon - sunLon) / 12;
    const err = (((t - target + 15) % 30) + 30) % 30 - 15;
    if (Math.abs(err) < 1e-8) {
      break;
    }
    jd -= err / TRUE_TITHIS_PER_DAY;
  }

  return jd;
}

/** Creates a memoized cumulative-Dasha-years-from-birth -> JD converter for any year mode */
function createDashaClock(
  chart: ChartCalculationResult,
  yearMode: MultiDashaYearMode
): (deltaYearsFromBirth: number) => number {
  const birthJDUT = chart.julianDayUT;
  const yearLengthDays = getYearLengthDays(yearMode);

  if (yearMode !== 'true_tithi') {
    return (deltaYearsFromBirth: number) => birthJDUT + deltaYearsFromBirth * yearLengthDays;
  }

  const sunLon = chart.planets[0].longitude;
  const moonLon = chart.planets[1].longitude;
  const birthTithi = normalize360(moonLon - sunLon) / 12;
  const cache = new Map<string, number>();

  return (deltaYearsFromBirth: number) => {
    if (Math.abs(deltaYearsFromBirth) < 1e-12) return birthJDUT;
    const key = deltaYearsFromBirth.toFixed(9);
    const hit = cache.get(key);
    if (hit !== undefined) return hit;
    const solved = solveTrueTithiJD(
      birthJDUT,
      birthTithi,
      deltaYearsFromBirth * 360,
      chart.config
    );
    cache.set(key, solved);
    return solved;
  };
}

/** Formats a Julian Day UT to strict Gregorian ISO YYYY-MM-DD in local chart offset */
export function formatIsoDate(jdUT: number, utcOffsetHours: number): string {
  const { year, month, day } = julianDayToDate(jdUT, utcOffsetHours);
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  if (year <= 0) {
    return `-${String(Math.abs(year - 1)).padStart(4, '0')}-${mm}-${dd}`;
  }
  return `${String(year).padStart(4, '0')}-${mm}-${dd}`;
}

/** Parses YYYY-MM-DD (at local 12:00 noon) to Julian Day UT */
export function parseIsoDateToJDUT(isoDate: string, utcOffsetHours: number): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) {
    const now = new Date();
    return dateToJulianDayUT(
      now.getFullYear(),
      now.getMonth() + 1,
      now.getDate(),
      12,
      0,
      0,
      utcOffsetHours
    );
  }
  const y = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  const d = parseInt(match[3], 10);
  return dateToJulianDayUT(y, m, d, 12, 0, 0, utcOffsetHours);
}

/** Returns today's local date as YYYY-MM-DD */
export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDurationYMD(years: number): string {
  const safe = Math.max(0, years);
  let totalDays = Math.round(safe * 360);
  const y = Math.floor(totalDays / 360);
  totalDays -= y * 360;
  const m = Math.floor(totalDays / 30);
  const d = totalDays - m * 30;
  if (y > 0) return `${y}y ${m}m ${d}d`;
  if (m > 0) return `${m}m ${d}d`;
  return `${d}d`;
}

export function formatSubDaysDuration(days: number): string {
  const safe = Math.max(0, days);
  if (safe >= 30) {
    const m = Math.floor(safe / 30);
    const d = Math.round(safe - m * 30);
    return `${m}m ${d}d`;
  }
  if (safe >= 1) {
    const d = Math.floor(safe);
    const h = Math.round((safe - d) * 24);
    return h > 0 ? `${d}d ${h}h` : `${d}d`;
  }
  const hours = safe * 24;
  const h = Math.floor(hours);
  const mins = Math.round((hours - h) * 60);
  return h > 0 ? `${h}h ${mins}m` : `${mins}m`;
}

export function getVargaMoonLongitude(natalMoonLon: number, vargaId: VargaId): number {
  if (vargaId === 'D1') return normalize360(natalMoonLon);
  const v = computeVargaSign(natalMoonLon, vargaId);
  return normalize360(v.signIndex * 30 + v.vargaDegree);
}

// ===========================================================================
// A. VIMSHOTTARI DASHA (120 YEARS — A23_Dasha120 + LOMOSHA / TARA-SHIFT 1..9)
// ===========================================================================

export const VIMSHOTTARI_LORDS: ReadonlyArray<{ lord: PlanetId; years: number }> = [
  { lord: 'Ketu', years: 7 },
  { lord: 'Venus', years: 20 },
  { lord: 'Sun', years: 6 },
  { lord: 'Moon', years: 10 },
  { lord: 'Mars', years: 7 },
  { lord: 'Rahu', years: 18 },
  { lord: 'Jupiter', years: 16 },
  { lord: 'Saturn', years: 19 },
  { lord: 'Mercury', years: 17 },
];

export interface TaraShiftOption {
  shift: number; // 1..9
  name: string;
  sanskrit: string;
  isPreset: boolean;
}

export const TARA_SHIFT_OPTIONS: ReadonlyArray<TaraShiftOption> = [
  { shift: 1, name: 'Janma', sanskrit: '1 · Janma (Standard)', isPreset: true },
  { shift: 2, name: 'Sampat', sanskrit: '2 · Sampat', isPreset: false },
  { shift: 3, name: 'Vipat', sanskrit: '3 · Vipat', isPreset: false },
  { shift: 4, name: 'Kshema', sanskrit: '4 · Kshema', isPreset: true },
  { shift: 5, name: 'Utpanna', sanskrit: '5 · Utpanna (Pratyari)', isPreset: true },
  { shift: 6, name: 'Sadhaka', sanskrit: '6 · Sadhaka', isPreset: false },
  { shift: 7, name: 'Vadha', sanskrit: '7 · Vadha (Naidhana)', isPreset: false },
  { shift: 8, name: 'Adhana', sanskrit: '8 · Adhana (Mitra)', isPreset: true },
  { shift: 9, name: 'Ati-Mitra', sanskrit: '9 · Parama Mitra', isPreset: false },
];

export interface VimshottariSD {
  mdLord: PlanetId;
  adLord: PlanetId;
  pdLord: PlanetId;
  lord: PlanetId;
  abbr: string;
  startJD: number;
  endJD: number;
  displayStartJD: number;
  startDate: string;
  endDate: string;
  durationYears: number;
  durationDays: number;
  elapsedBeforeBirth: boolean;
  spansBirth: boolean;
}

export interface VimshottariPD {
  mdLord: PlanetId;
  adLord: PlanetId;
  lord: PlanetId;
  abbr: string;
  startJD: number;
  endJD: number;
  displayStartJD: number;
  startDate: string;
  endDate: string;
  durationYears: number;
  durationDays: number;
  elapsedBeforeBirth: boolean;
  spansBirth: boolean;
  isBirthMD: boolean;
}

export interface VimshottariAD {
  mdLord: PlanetId;
  lord: PlanetId;
  abbr: string;
  startJD: number;
  endJD: number;
  displayStartJD: number;
  startDate: string;
  endDate: string;
  durationYears: number;
  effectiveYears: number;
  durationDays: number;
  elapsedBeforeBirth: boolean;
  spansBirth: boolean;
  pratyantardashas: VimshottariPD[];
}

export interface VimshottariMD {
  index: number;
  lord: PlanetId;
  abbr: string;
  fullYears: number;
  effectiveYears: number;
  theoreticalStartJD: number;
  startJD: number;
  endJD: number;
  startDate: string;
  endDate: string;
  isBirthMD: boolean;
  antardashas: VimshottariAD[];
}

export interface VimshottariEngineResult {
  yearMode: MultiDashaYearMode;
  yearLengthDays: number;
  taraShift: number;
  taraShiftName: string;
  birthJDUT: number;
  utcOffsetHours: number;
  birthNakshatra: string;
  birthNakshatraIndex1: number;
  birthPada: number;
  startLord: PlanetId;
  elapsedFraction: number;
  remainingFraction: number;
  balanceYears: number;
  balanceLabel: string;
  mahadashas: VimshottariMD[];
}

export interface ActiveVimshottariPointer {
  mdIndex: number;
  md: VimshottariMD;
  ad: VimshottariAD;
  pd: VimshottariPD;
  sd: VimshottariSD;
}

/** On-demand 4th-level Sookshma Dasha (SD) expansion for any Vimshottari PD */
export function computeVimshottariSookshmas(
  pd: VimshottariPD,
  birthJDUT: number,
  utcOffsetHours: number,
  yearLengthDays: number
): VimshottariSD[] {
  const startIdx = VIMSHOTTARI_LORDS.findIndex((o) => o.lord === pd.lord);
  const result: VimshottariSD[] = [];
  let cursor = pd.startJD;

  for (let s = 0; s < 9; s++) {
    const spec = VIMSHOTTARI_LORDS[(startIdx + s) % 9];
    const sdYears = (pd.durationYears * spec.years) / 120;
    const sdDays = sdYears * yearLengthDays;
    const sdStart = cursor;
    const sdEnd = cursor + sdDays;

    const elapsedBeforeBirth = pd.isBirthMD && sdEnd <= birthJDUT;
    const spansBirth = pd.isBirthMD && sdStart < birthJDUT && sdEnd > birthJDUT;
    const displayStartJD = spansBirth ? birthJDUT : sdStart;

    result.push({
      mdLord: pd.mdLord,
      adLord: pd.adLord,
      pdLord: pd.lord,
      lord: spec.lord,
      abbr: PLANET_META[spec.lord].abbr,
      startJD: sdStart,
      endJD: sdEnd,
      displayStartJD,
      startDate: formatIsoDate(displayStartJD, utcOffsetHours),
      endDate: formatIsoDate(sdEnd, utcOffsetHours),
      durationYears: sdYears,
      durationDays: sdDays,
      elapsedBeforeBirth,
      spansBirth,
    });
    cursor = sdEnd;
  }

  return result;
}

export function computeVimshottariEngine(
  chart: ChartCalculationResult,
  yearMode: MultiDashaYearMode = 'tithi',
  taraShift = 1
): VimshottariEngineResult {
  const safeShift = Math.min(9, Math.max(1, Math.round(taraShift)));
  const yearLengthDays = getYearLengthDays(yearMode);
  const moonLon = normalize360(chart.planets[1].longitude);
  const birthJDUT = chart.julianDayUT;
  const utcOffsetHours = chart.input.utcOffset;

  const nakSpan = 360 / 27;
  const nakIndex0 = Math.floor(moonLon / nakSpan) % 27;
  const nakIndex1Based = nakIndex0 + 1; // 1..27
  const offsetInNak = moonLon - nakIndex0 * nakSpan;
  const elapsedFraction = offsetInNak / nakSpan;
  const remainingFraction = 1 - elapsedFraction;
  const birthPada = Math.min(4, Math.floor(elapsedFraction * 4) + 1);

  // Exact Vinay Jha Lomasha / Tara-Shift formula
  const startOrderIdx = ((nakIndex1Based - (safeShift - 1) + 27 - 1) % 9 + 9) % 9;
  const startSpec = VIMSHOTTARI_LORDS[startOrderIdx];
  const balanceYears = startSpec.years * remainingFraction;
  const clock = createDashaClock(chart, yearMode);
  const firstTheoreticalOffsetYears = -startSpec.years * elapsedFraction;

  const mahadashas: VimshottariMD[] = [];
  let mdOffsetYears = firstTheoreticalOffsetYears;
  const mdCount = elapsedFraction > 0.0005 ? 10 : 9;

  for (let i = 0; i < mdCount; i++) {
    const orderIdx = (startOrderIdx + i) % 9;
    const { lord, years } = VIMSHOTTARI_LORDS[orderIdx];
    const mStartYears = mdOffsetYears;
    const mEndYears = mStartYears + years;
    const mStartTheoretical = clock(mStartYears);
    const mEndJD = clock(mEndYears);
    const mStartEffective = i === 0 ? birthJDUT : mStartTheoretical;

    const antardashas: VimshottariAD[] = [];
    let adOffsetYears = mStartYears;

    for (let j = 0; j < 9; j++) {
      const adIdx = (orderIdx + j) % 9;
      const adSpec = VIMSHOTTARI_LORDS[adIdx];
      const adYears = (years * adSpec.years) / 120;
      const adStartYears = adOffsetYears;
      const adEndYears = adStartYears + adYears;
      const adStart = clock(adStartYears);
      const adEnd = clock(adEndYears);
      const adDays = adEnd - adStart;

      const elapsedBeforeBirth = i === 0 && adEnd <= birthJDUT;
      const spansBirth = i === 0 && adStart < birthJDUT && adEnd > birthJDUT;
      const displayStartJD = spansBirth ? birthJDUT : adStart;

      const pratyantardashas: VimshottariPD[] = [];
      let pdOffsetYears = adStartYears;

      for (let k = 0; k < 9; k++) {
        const pdIdx = (adIdx + k) % 9;
        const pdSpec = VIMSHOTTARI_LORDS[pdIdx];
        const pdYears = (adYears * pdSpec.years) / 120;
        const pdStartYears = pdOffsetYears;
        const pdEndYears = pdStartYears + pdYears;
        const pdStart = clock(pdStartYears);
        const pdEnd = clock(pdEndYears);
        const pdDays = pdEnd - pdStart;

        const pdElapsedBeforeBirth = i === 0 && pdEnd <= birthJDUT;
        const pdSpansBirth = i === 0 && pdStart < birthJDUT && pdEnd > birthJDUT;
        const pdDisplayStartJD = pdSpansBirth ? birthJDUT : pdStart;

        pratyantardashas.push({
          mdLord: lord,
          adLord: adSpec.lord,
          lord: pdSpec.lord,
          abbr: PLANET_META[pdSpec.lord].abbr,
          startJD: pdStart,
          endJD: pdEnd,
          displayStartJD: pdDisplayStartJD,
          startDate: formatIsoDate(pdDisplayStartJD, utcOffsetHours),
          endDate: formatIsoDate(pdEnd, utcOffsetHours),
          durationYears: pdYears,
          durationDays: pdDays,
          elapsedBeforeBirth: pdElapsedBeforeBirth,
          spansBirth: pdSpansBirth,
          isBirthMD: i === 0,
        });

        pdOffsetYears = pdEndYears;
      }

      antardashas.push({
        mdLord: lord,
        lord: adSpec.lord,
        abbr: PLANET_META[adSpec.lord].abbr,
        startJD: adStart,
        endJD: adEnd,
        displayStartJD,
        startDate: formatIsoDate(displayStartJD, utcOffsetHours),
        endDate: formatIsoDate(adEnd, utcOffsetHours),
        durationYears: adYears,
        effectiveYears: elapsedBeforeBirth
          ? 0
          : spansBirth
          ? Math.max(0, adEndYears)
          : adYears,
        durationDays: adDays,
        elapsedBeforeBirth,
        spansBirth,
        pratyantardashas,
      });

      adOffsetYears = adEndYears;
    }

    mahadashas.push({
      index: i,
      lord,
      abbr: PLANET_META[lord].abbr,
      fullYears: years,
      effectiveYears: i === 0 ? balanceYears : years,
      theoreticalStartJD: mStartTheoretical,
      startJD: mStartEffective,
      endJD: mEndJD,
      startDate: formatIsoDate(mStartEffective, utcOffsetHours),
      endDate: formatIsoDate(mEndJD, utcOffsetHours),
      isBirthMD: i === 0,
      antardashas,
    });

    mdOffsetYears = mEndYears;
  }

  const taraMeta =
    TARA_SHIFT_OPTIONS.find((t) => t.shift === safeShift) ?? TARA_SHIFT_OPTIONS[0];

  return {
    yearMode,
    yearLengthDays,
    taraShift: safeShift,
    taraShiftName: taraMeta.name,
    birthJDUT,
    utcOffsetHours,
    birthNakshatra: NAKSHATRA_LIST[nakIndex0].name,
    birthNakshatraIndex1: nakIndex1Based,
    birthPada,
    startLord: startSpec.lord,
    elapsedFraction,
    remainingFraction,
    balanceYears,
    balanceLabel: formatDurationYMD(balanceYears),
    mahadashas,
  };
}

export function findActiveVimshottariAtJD(
  res: VimshottariEngineResult,
  targetJDUT: number
): ActiveVimshottariPointer | null {
  for (const md of res.mahadashas) {
    if (targetJDUT >= md.startJD && targetJDUT < md.endJD) {
      for (const ad of md.antardashas) {
        if (!ad.elapsedBeforeBirth && targetJDUT >= ad.displayStartJD && targetJDUT < ad.endJD) {
          for (const pd of ad.pratyantardashas) {
            if (
              !pd.elapsedBeforeBirth &&
              targetJDUT >= pd.displayStartJD &&
              targetJDUT < pd.endJD
            ) {
              const sookshmas = computeVimshottariSookshmas(
                pd,
                res.birthJDUT,
                res.utcOffsetHours,
                res.yearLengthDays
              );
              const sd =
                sookshmas.find(
                  (s) =>
                    !s.elapsedBeforeBirth &&
                    targetJDUT >= s.displayStartJD &&
                    targetJDUT < s.endJD
                ) ?? sookshmas[0];
              return { mdIndex: md.index, md, ad, pd, sd };
            }
          }
        }
      }
    }
  }
  return null;
}

// ===========================================================================
// B. KALACHAKRA DASHA (A74_KCDmodule — EXACT 16 SEQUENCES + VARGA SUPPORT)
// ===========================================================================

/** Exact A74_KCDmodule sign years (0=Aries .. 11=Pisces) */
export const KCD_SIGN_YEARS: ReadonlyArray<number> = [
  7,  // 0 Aries
  16, // 1 Taurus
  9,  // 2 Gemini
  21, // 3 Cancer
  5,  // 4 Leo
  9,  // 5 Virgo
  16, // 6 Libra
  7,  // 7 Scorpio
  10, // 8 Sagittarius
  4,  // 9 Capricorn
  4,  // 10 Aquarius
  10, // 11 Pisces
];

/**
 * Exact A74_KCDmodule 4-group Nakshatra lookup (1-indexed Ashwini=1 .. Revati=27):
 *  - Group 1 (Savya):    [1, 3, 7, 9, 13, 15, 19, 21, 25, 27]
 *  - Group 2 (Savya):    [2, 8, 14, 20, 26]
 *  - Group 3 (Apasavya): [4, 10, 16, 22]
 *  - Group 4 (Apasavya): [5, 6, 11, 12, 17, 18, 23, 24]
 */
export const KCD_GROUP_NAKSHATRAS_1BASED: Record<1 | 2 | 3 | 4, ReadonlyArray<number>> = {
  1: [1, 3, 7, 9, 13, 15, 19, 21, 25, 27],
  2: [2, 8, 14, 20, 26],
  3: [4, 10, 16, 22],
  4: [5, 6, 11, 12, 17, 18, 23, 24],
};

/**
 * Exact A74_KCDmodule 16 Rashi sequences indexed 1..16 via:
 *   seqIndex = (pada - 1) * 4 + group
 * Signs stored as 1-based (1=Aries .. 12=Pisces) matching A74_KCDmodule tables verbatim.
 */
export const KCD_SEQUENCES_1_TO_16_1BASED: Record<number, ReadonlyArray<number>> = {
  1: [1, 2, 3, 4, 5, 6, 7, 8, 9],
  2: [8, 7, 6, 4, 5, 3, 2, 1, 12],
  3: [9, 10, 11, 12, 1, 2, 3, 5, 4],
  4: [12, 11, 10, 9, 8, 7, 6, 5, 4],
  5: [10, 11, 12, 8, 7, 6, 4, 5, 3],
  6: [11, 10, 9, 1, 2, 3, 4, 5, 6],
  7: [6, 7, 8, 12, 11, 10, 9, 8, 7],
  8: [3, 2, 1, 9, 10, 11, 12, 1, 2],
  9: [2, 1, 12, 11, 10, 9, 1, 2, 3],
  10: [7, 8, 9, 10, 11, 12, 8, 7, 6],
  11: [6, 5, 4, 3, 2, 1, 9, 10, 11],
  12: [3, 5, 4, 6, 7, 8, 12, 11, 10],
  13: [4, 5, 6, 7, 8, 9, 10, 11, 12],
  14: [4, 5, 3, 2, 1, 12, 11, 10, 9],
  15: [12, 1, 2, 3, 5, 4, 6, 7, 8],
  16: [9, 8, 7, 6, 5, 4, 3, 2, 1],
};

/** 0-based (0=Aries .. 11=Pisces) sequences grouped by (group 1..4)[pada - 1] */
export const KCD_GROUP_SEQUENCES: Record<1 | 2 | 3 | 4, ReadonlyArray<ReadonlyArray<number>>> = {
  1: [1, 5, 9, 13].map((seqIdx) => KCD_SEQUENCES_1_TO_16_1BASED[seqIdx].map((s) => s - 1)),
  2: [2, 6, 10, 14].map((seqIdx) => KCD_SEQUENCES_1_TO_16_1BASED[seqIdx].map((s) => s - 1)),
  3: [3, 7, 11, 15].map((seqIdx) => KCD_SEQUENCES_1_TO_16_1BASED[seqIdx].map((s) => s - 1)),
  4: [4, 8, 12, 16].map((seqIdx) => KCD_SEQUENCES_1_TO_16_1BASED[seqIdx].map((s) => s - 1)),
};

export type KcdGatiName =
  | 'Arambha'
  | 'Sama'
  | 'Markati'
  | 'Manduki'
  | 'Simhavalokana'
  | 'Shashthashta'
  | 'Parivartana';

export type KcdGatiPolarity = 'Shubha' | 'Ashubha' | 'Neutral';

export interface KcdGatiInfo {
  name: KcdGatiName;
  stepDelta: number; // signed shortest step or +1/-1
  polarity: KcdGatiPolarity;
  label: string;
}

export function classifyKcdGati(prevSign: number | null, currSign: number): KcdGatiInfo {
  if (prevSign === null) {
    return {
      name: 'Arambha',
      stepDelta: 0,
      polarity: 'Neutral',
      label: 'Cycle Start',
    };
  }
  const fwd = (currSign - prevSign + 12) % 12;
  const signed = fwd <= 6 ? fwd : fwd - 12;
  if (fwd === 1) {
    return { name: 'Sama', stepDelta: 1, polarity: 'Shubha', label: 'Sama (+1)' };
  }
  if (fwd === 11) {
    return { name: 'Markati', stepDelta: -1, polarity: 'Ashubha', label: 'Markati (-1)' };
  }
  if (fwd === 2 || fwd === 10) {
    return {
      name: 'Manduki',
      stepDelta: signed,
      polarity: 'Ashubha',
      label: `Manduki (${signed > 0 ? '+' : ''}${signed})`,
    };
  }
  if (fwd === 4 || fwd === 8) {
    return {
      name: 'Simhavalokana',
      stepDelta: signed,
      polarity: 'Ashubha',
      label: `Simhavalokana (${signed > 0 ? '+' : ''}${signed})`,
    };
  }
  if (fwd === 5 || fwd === 7) {
    return {
      name: 'Shashthashta',
      stepDelta: signed,
      polarity: 'Shubha',
      label: `Shashthashta (${signed > 0 ? '+' : ''}${signed})`,
    };
  }
  return {
    name: 'Parivartana',
    stepDelta: signed,
    polarity: 'Neutral',
    label: `Shift (${signed > 0 ? '+' : ''}${signed})`,
  };
}

export interface KalachakraAD {
  mdSignIndex: number;
  signIndex: number;
  signName: string;
  signSanskrit: string;
  gati: KcdGatiInfo;
  startJD: number;
  endJD: number;
  displayStartJD: number;
  startDate: string;
  endDate: string;
  durationYears: number;
  effectiveYears: number;
  durationDays: number;
  elapsedBeforeBirth: boolean;
  spansBirth: boolean;
}

export interface KalachakraMD {
  index: number;
  cycle: number; // 1 = Janma Pada sequence, 2 = Continuation
  signIndex: number;
  signName: string;
  signSanskrit: string;
  gati: KcdGatiInfo;
  fullYears: number;
  effectiveYears: number;
  theoreticalStartJD: number;
  startJD: number;
  endJD: number;
  startDate: string;
  endDate: string;
  elapsedBeforeBirth: boolean;
  spansBirth: boolean;
  antardashas: KalachakraAD[];
}

export interface KalachakraEngineResult {
  vargaId: VargaId;
  effectiveMoonLongitude: number;
  yearMode: MultiDashaYearMode;
  yearLengthDays: number;
  birthJDUT: number;
  utcOffsetHours: number;
  birthNakshatra: string;
  birthPada: number;
  nakshatraGroup: 1 | 2 | 3 | 4;
  seqIndex: number; // 1..16 = (pada - 1) * 4 + group
  direction: 'Savya' | 'Apasavya';
  paramayuYears: number;
  paramayuSolarYears: number;
  dehaSignIndex: number;
  dehaSignName: string;
  jeevaSignIndex: number;
  jeevaSignName: string;
  padaElapsedFraction: number;
  padaRemainingFraction: number;
  birthBalanceTotalYears: number;
  mahadashas: KalachakraMD[];
}

export interface ActiveKalachakraPointer {
  mdIndex: number;
  md: KalachakraMD;
  ad: KalachakraAD;
}

export function getKcdNakshatraGroup(nakIndex0: number): {
  group: 1 | 2 | 3 | 4;
  direction: 'Savya' | 'Apasavya';
} {
  const nak1Based = (nakIndex0 % 27) + 1;
  if (KCD_GROUP_NAKSHATRAS_1BASED[1].includes(nak1Based)) {
    return { group: 1, direction: 'Savya' };
  }
  if (KCD_GROUP_NAKSHATRAS_1BASED[2].includes(nak1Based)) {
    return { group: 2, direction: 'Savya' };
  }
  if (KCD_GROUP_NAKSHATRAS_1BASED[3].includes(nak1Based)) {
    return { group: 3, direction: 'Apasavya' };
  }
  return { group: 4, direction: 'Apasavya' };
}

export function computeKalachakraEngine(
  chart: ChartCalculationResult,
  yearMode: MultiDashaYearMode = 'tithi',
  vargaId: VargaId = 'D1'
): KalachakraEngineResult {
  const yearLengthDays = getYearLengthDays(yearMode);
  const birthJDUT = chart.julianDayUT;
  const utcOffsetHours = chart.input.utcOffset;
  const effectiveMoonLon = getVargaMoonLongitude(chart.planets[1].longitude, vargaId);

  const nakSpan = 360 / 27;
  const nakIndex0 = Math.floor(effectiveMoonLon / nakSpan) % 27;
  const nakFrac = (effectiveMoonLon - nakIndex0 * nakSpan) / nakSpan;
  const birthPada = Math.min(4, Math.floor(nakFrac * 4) + 1); // 1..4
  const padaElapsedFraction = (4 * nakFrac) % 1;
  const padaRemainingFraction = 1 - padaElapsedFraction;

  const { group, direction } = getKcdNakshatraGroup(nakIndex0);
  const seqIndex = (birthPada - 1) * 4 + group; // 1..16
  const baseSeq = KCD_SEQUENCES_1_TO_16_1BASED[seqIndex].map((s) => s - 1);
  const paramayuYears = baseSeq.reduce((sum, s) => sum + KCD_SIGN_YEARS[s], 0);
  const paramayuSolarYears = (paramayuYears * yearLengthDays) / A74_SOLAR_YEAR_DAYS;

  // Deha & Jeeva signs: Savya => Deha = first, Jeeva = last; Apasavya => Jeeva = first, Deha = last
  const firstSign = baseSeq[0];
  const lastSign = baseSeq[baseSeq.length - 1];
  const dehaSignIndex = direction === 'Savya' ? firstSign : lastSign;
  const jeevaSignIndex = direction === 'Savya' ? lastSign : firstSign;

  // Next continuation sequence in the same Savya/Apasavya 8-pada wheel if birth balance < 120 years
  const wheelGroups: [1 | 2 | 3 | 4, 1 | 2 | 3 | 4] = direction === 'Savya' ? [1, 2] : [3, 4];
  const currentWheelSlot = (group === wheelGroups[0] ? 0 : 4) + (birthPada - 1); // 0..7
  const nextWheelSlot = (currentWheelSlot + 1) % 8;
  const nextGroup = wheelGroups[Math.floor(nextWheelSlot / 4)];
  const nextPadaIdx = nextWheelSlot % 4;
  const nextSeq = KCD_GROUP_SEQUENCES[nextGroup][nextPadaIdx];
  const nextParamayu = nextSeq.reduce((sum, s) => sum + KCD_SIGN_YEARS[s], 0);

  const elapsedYearsAtBirth = padaElapsedFraction * paramayuYears;
  const clock = createDashaClock(chart, yearMode);

  const mahadashas: KalachakraMD[] = [];
  let mdOffsetYears = -elapsedYearsAtBirth;
  let globalIdx = 0;

  const cyclesToBuild: Array<{ cycle: number; seq: ReadonlyArray<number>; cycleParamayu: number }> = [
    { cycle: 1, seq: baseSeq, cycleParamayu: paramayuYears },
    { cycle: 2, seq: nextSeq, cycleParamayu: nextParamayu },
  ];

  let prevSign: number | null = null;

  for (const cyc of cyclesToBuild) {
    for (let i = 0; i < cyc.seq.length; i++) {
      const signIndex = cyc.seq[i];
      const fullYears = KCD_SIGN_YEARS[signIndex];
      const mdStartYears = mdOffsetYears;
      const mdEndYears = mdStartYears + fullYears;
      const mdStartTheoretical = clock(mdStartYears);
      const mdEndJD = clock(mdEndYears);
      const elapsedBeforeBirth = mdEndJD <= birthJDUT;
      const spansBirth = mdStartTheoretical < birthJDUT && mdEndJD > birthJDUT;
      const mdStartEffective = spansBirth ? birthJDUT : mdStartTheoretical;
      const effectiveYears = elapsedBeforeBirth
        ? 0
        : spansBirth
        ? Math.max(0, mdEndYears)
        : fullYears;

      const gati = classifyKcdGati(prevSign, signIndex);

      // Proportional Antardashas cycling through the 9 signs of this sequence starting from i
      const antardashas: KalachakraAD[] = [];
      let adOffsetYears = mdStartYears;
      let prevAdSign: number | null = null;

      for (let j = 0; j < cyc.seq.length; j++) {
        const adSignIndex = cyc.seq[(i + j) % cyc.seq.length];
        const adYears = (fullYears * KCD_SIGN_YEARS[adSignIndex]) / cyc.cycleParamayu;
        const adStartYears = adOffsetYears;
        const adEndYears = adStartYears + adYears;
        const adStart = clock(adStartYears);
        const adEnd = clock(adEndYears);
        const adDays = adEnd - adStart;
        const adElapsedBeforeBirth = adEnd <= birthJDUT;
        const adSpansBirth = adStart < birthJDUT && adEnd > birthJDUT;
        const adDisplayStartJD = adSpansBirth ? birthJDUT : adStart;

        antardashas.push({
          mdSignIndex: signIndex,
          signIndex: adSignIndex,
          signName: RASHI_NAMES[adSignIndex].en,
          signSanskrit: RASHI_NAMES[adSignIndex].sa,
          gati: classifyKcdGati(prevAdSign, adSignIndex),
          startJD: adStart,
          endJD: adEnd,
          displayStartJD: adDisplayStartJD,
          startDate: formatIsoDate(adDisplayStartJD, utcOffsetHours),
          endDate: formatIsoDate(adEnd, utcOffsetHours),
          durationYears: adYears,
          effectiveYears: adElapsedBeforeBirth
            ? 0
            : adSpansBirth
            ? Math.max(0, adEndYears)
            : adYears,
          durationDays: adDays,
          elapsedBeforeBirth: adElapsedBeforeBirth,
          spansBirth: adSpansBirth,
        });

        prevAdSign = adSignIndex;
        adOffsetYears = adEndYears;
      }

      if (!elapsedBeforeBirth) {
        mahadashas.push({
          index: globalIdx,
          cycle: cyc.cycle,
          signIndex,
          signName: RASHI_NAMES[signIndex].en,
          signSanskrit: RASHI_NAMES[signIndex].sa,
          gati,
          fullYears,
          effectiveYears,
          theoreticalStartJD: mdStartTheoretical,
          startJD: mdStartEffective,
          endJD: mdEndJD,
          startDate: formatIsoDate(mdStartEffective, utcOffsetHours),
          endDate: formatIsoDate(mdEndJD, utcOffsetHours),
          elapsedBeforeBirth,
          spansBirth,
          antardashas,
        });
        globalIdx += 1;
      }

      prevSign = signIndex;
      mdOffsetYears = mdEndYears;
    }
  }

  return {
    vargaId,
    effectiveMoonLongitude: effectiveMoonLon,
    yearMode,
    yearLengthDays,
    birthJDUT,
    utcOffsetHours,
    birthNakshatra: NAKSHATRA_LIST[nakIndex0].name,
    birthPada,
    nakshatraGroup: group,
    seqIndex,
    direction,
    paramayuYears,
    paramayuSolarYears,
    dehaSignIndex,
    dehaSignName: RASHI_NAMES[dehaSignIndex].en,
    jeevaSignIndex,
    jeevaSignName: RASHI_NAMES[jeevaSignIndex].en,
    padaElapsedFraction,
    padaRemainingFraction,
    birthBalanceTotalYears: paramayuYears * padaRemainingFraction,
    mahadashas,
  };
}

export function findActiveKalachakraAtJD(
  res: KalachakraEngineResult,
  targetJDUT: number
): ActiveKalachakraPointer | null {
  for (const md of res.mahadashas) {
    if (targetJDUT >= md.startJD && targetJDUT < md.endJD) {
      const ad =
        md.antardashas.find(
          (a) => !a.elapsedBeforeBirth && targetJDUT >= a.displayStartJD && targetJDUT < a.endJD
        ) ?? md.antardashas[0];
      return { mdIndex: md.index, md, ad };
    }
  }
  return null;
}

// ===========================================================================
// C. ASHTOTTARI DASHA (108 YEARS — 28-NAKSHATRA ABHIJIT ARDRA-START)
// ===========================================================================

export const ASHTOTTARI_LORDS: ReadonlyArray<{
  lord: PlanetId;
  years: number;
  starCount: number;
}> = [
  { lord: 'Sun', years: 6, starCount: 4 },
  { lord: 'Moon', years: 15, starCount: 3 },
  { lord: 'Mars', years: 8, starCount: 4 },
  { lord: 'Mercury', years: 17, starCount: 3 },
  { lord: 'Saturn', years: 10, starCount: 4 },
  { lord: 'Jupiter', years: 19, starCount: 3 },
  { lord: 'Rahu', years: 12, starCount: 4 },
  { lord: 'Venus', years: 21, starCount: 3 },
];

interface Nakshatra28Segment {
  index28: number; // 0..27 starting from Ashwini
  name: string;
  startDeg: number;
  endDeg: number;
  ashtottariLordIndex: number; // 0..7 in ASHTOTTARI_LORDS
  offsetInLordGroup: number;   // 0..(starCount-1)
}

/** Build the exact 28-Nakshatra zodiac including Abhijit (276°40' .. 280°53'20") */
function build28NakshatraSegments(): Nakshatra28Segment[] {
  const span27 = 360 / 27;
  const abhijitStart = 276 + 40 / 60; // 276°40' (4th Pada of Uttara Ashadha)
  const abhijitEnd = 280 + 53 / 60 + 20 / 3600; // 280°53'20" (1/15th of Shravana)

  const raw: Array<{ name: string; startDeg: number; endDeg: number }> = [];
  for (let i = 0; i < 27; i++) {
    const baseStart = i * span27;
    const baseEnd = (i + 1) * span27;
    if (i === 20) {
      // Uttara Ashadha trimmed to 266°40' .. 276°40', followed by Abhijit
      raw.push({ name: NAKSHATRA_LIST[i].name, startDeg: baseStart, endDeg: abhijitStart });
      raw.push({ name: 'Abhijit', startDeg: abhijitStart, endDeg: abhijitEnd });
    } else if (i === 21) {
      // Shravana trimmed to 280°53'20" .. 293°20'
      raw.push({ name: NAKSHATRA_LIST[i].name, startDeg: abhijitEnd, endDeg: baseEnd });
    } else {
      raw.push({ name: NAKSHATRA_LIST[i].name, startDeg: baseStart, endDeg: baseEnd });
    }
  }

  // Ardra is index 5 (0-based in both 27 and 28 lists since Abhijit is after index 20)
  const ardaStartIdx = 5;
  const lordMap: Array<{ lordIdx: number; offset: number }> = new Array(28);
  let cursor = ardaStartIdx;
  for (let l = 0; l < ASHTOTTARI_LORDS.length; l++) {
    const count = ASHTOTTARI_LORDS[l].starCount;
    for (let k = 0; k < count; k++) {
      lordMap[cursor % 28] = { lordIdx: l, offset: k };
      cursor += 1;
    }
  }

  return raw.map((seg, idx) => ({
    index28: idx,
    name: seg.name,
    startDeg: seg.startDeg,
    endDeg: seg.endDeg,
    ashtottariLordIndex: lordMap[idx].lordIdx,
    offsetInLordGroup: lordMap[idx].offset,
  }));
}

const NAKSHATRA_28_SEGMENTS: ReadonlyArray<Nakshatra28Segment> = build28NakshatraSegments();

const RASHI_LORDS_0_11: ReadonlyArray<PlanetId> = [
  'Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury',
  'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter',
];

export interface AshtottariApplicability {
  isApplicable: boolean;
  pakshaRuleMet: boolean;
  rahuRuleMet: boolean;
  label: string;
  detail: string;
}

export interface AshtottariPD {
  mdLord: PlanetId;
  adLord: PlanetId;
  lord: PlanetId;
  abbr: string;
  startJD: number;
  endJD: number;
  displayStartJD: number;
  startDate: string;
  endDate: string;
  durationYears: number;
  durationDays: number;
  elapsedBeforeBirth: boolean;
  spansBirth: boolean;
}

export interface AshtottariAD {
  mdLord: PlanetId;
  lord: PlanetId;
  abbr: string;
  startJD: number;
  endJD: number;
  displayStartJD: number;
  startDate: string;
  endDate: string;
  durationYears: number;
  durationDays: number;
  elapsedBeforeBirth: boolean;
  spansBirth: boolean;
  pratyantardashas: AshtottariPD[];
}

export interface AshtottariMD {
  index: number;
  lord: PlanetId;
  abbr: string;
  fullYears: number;
  effectiveYears: number;
  startJD: number;
  endJD: number;
  startDate: string;
  endDate: string;
  isBirthMD: boolean;
  antardashas: AshtottariAD[];
}

export interface AshtottariEngineResult {
  yearMode: MultiDashaYearMode;
  yearLengthDays: number;
  birthJDUT: number;
  utcOffsetHours: number;
  nakshatra28Name: string;
  isAbhijit: boolean;
  startLord: PlanetId;
  balanceYears: number;
  balanceLabel: string;
  applicability: AshtottariApplicability;
  mahadashas: AshtottariMD[];
}

export interface ActiveAshtottariPointer {
  mdIndex: number;
  md: AshtottariMD;
  ad: AshtottariAD;
  pd: AshtottariPD;
}

function evaluateAshtottariApplicability(chart: ChartCalculationResult): AshtottariApplicability {
  const isDayBirth =
    chart.julianDayUT >= chart.solarEvents.sunriseJDUT &&
    chart.julianDayUT < chart.solarEvents.sunsetJDUT;
  const paksha = chart.panchanga.paksha;
  const pakshaRuleMet =
    (paksha === 'Krishna' && isDayBirth) || (paksha === 'Shukla' && !isDayBirth);

  const lagnaSign = chart.ascendant.signIndex;
  const lagnaLordId = RASHI_LORDS_0_11[lagnaSign];
  const lagnaLord = chart.planets.find((p) => p.id === lagnaLordId);
  const rahu = chart.planets.find((p) => p.id === 'Rahu');
  let rahuRuleMet = false;
  let rahuRelHouse = 0;

  if (lagnaLord && rahu) {
    rahuRelHouse = ((rahu.signIndex - lagnaLord.signIndex + 12) % 12) + 1;
    rahuRuleMet = rahu.signIndex !== lagnaSign && [4, 5, 7, 9, 10].includes(rahuRelHouse);
  }

  const isApplicable = pakshaRuleMet || rahuRuleMet;
  const reasons: string[] = [];
  if (pakshaRuleMet) {
    reasons.push(
      paksha === 'Krishna' ? 'Krishna Paksha day birth' : 'Shukla Paksha night birth'
    );
  }
  if (rahuRuleMet) {
    reasons.push(`Rahu in H${rahuRelHouse} (Kendra/Trikona) from Lagna lord ${lagnaLordId}`);
  }

  return {
    isApplicable,
    pakshaRuleMet,
    rahuRuleMet,
    label: isApplicable ? 'Applicable (Classical)' : 'Conditional Reference',
    detail: isApplicable
      ? reasons.join(' · ')
      : `${paksha} Paksha ${isDayBirth ? 'day' : 'night'} birth & Rahu in H${rahuRelHouse || '?'} from ${lagnaLordId}`,
  };
}

export function computeAshtottariEngine(
  chart: ChartCalculationResult,
  yearMode: MultiDashaYearMode = 'tithi'
): AshtottariEngineResult {
  const yearLengthDays = getYearLengthDays(yearMode);
  const birthJDUT = chart.julianDayUT;
  const utcOffsetHours = chart.input.utcOffset;
  const moonLon = normalize360(chart.planets[1].longitude);

  const seg =
    NAKSHATRA_28_SEGMENTS.find((s) => moonLon >= s.startDeg && moonLon < s.endDeg) ??
    NAKSHATRA_28_SEGMENTS[NAKSHATRA_28_SEGMENTS.length - 1];

  const startOrderIdx = seg.ashtottariLordIndex;
  const startSpec = ASHTOTTARI_LORDS[startOrderIdx];
  const fracInSeg = (moonLon - seg.startDeg) / (seg.endDeg - seg.startDeg);
  const elapsedFractionInGroup = (seg.offsetInLordGroup + fracInSeg) / startSpec.starCount;
  const remainingFraction = 1 - elapsedFractionInGroup;
  const balanceYears = startSpec.years * remainingFraction;

  const clock = createDashaClock(chart, yearMode);

  const mahadashas: AshtottariMD[] = [];
  let mdOffsetYears = -startSpec.years * elapsedFractionInGroup;
  // Build 10 MDs (~120+ years from birth)
  const mdCount = 10;

  for (let i = 0; i < mdCount; i++) {
    const orderIdx = (startOrderIdx + i) % 8;
    const { lord, years } = ASHTOTTARI_LORDS[orderIdx];
    const mStartYears = mdOffsetYears;
    const mEndYears = mStartYears + years;
    const mStartTheoretical = clock(mStartYears);
    const mEndJD = clock(mEndYears);
    const mStartEffective = i === 0 ? birthJDUT : mStartTheoretical;

    const antardashas: AshtottariAD[] = [];
    let adOffsetYears = mStartYears;

    for (let j = 0; j < 8; j++) {
      const adIdx = (orderIdx + j) % 8;
      const adSpec = ASHTOTTARI_LORDS[adIdx];
      const adYears = (years * adSpec.years) / 108;
      const adStartYears = adOffsetYears;
      const adEndYears = adStartYears + adYears;
      const adStart = clock(adStartYears);
      const adEnd = clock(adEndYears);
      const adDays = adEnd - adStart;
      const adElapsedBeforeBirth = i === 0 && adEnd <= birthJDUT;
      const adSpansBirth = i === 0 && adStart < birthJDUT && adEnd > birthJDUT;
      const adDisplayStartJD = adSpansBirth ? birthJDUT : adStart;

      const pratyantardashas: AshtottariPD[] = [];
      let pdOffsetYears = adStartYears;

      for (let k = 0; k < 8; k++) {
        const pdIdx = (adIdx + k) % 8;
        const pdSpec = ASHTOTTARI_LORDS[pdIdx];
        const pdYears = (adYears * pdSpec.years) / 108;
        const pdStartYears = pdOffsetYears;
        const pdEndYears = pdStartYears + pdYears;
        const pdStart = clock(pdStartYears);
        const pdEnd = clock(pdEndYears);
        const pdDays = pdEnd - pdStart;
        const pdElapsedBeforeBirth = i === 0 && pdEnd <= birthJDUT;
        const pdSpansBirth = i === 0 && pdStart < birthJDUT && pdEnd > birthJDUT;
        const pdDisplayStartJD = pdSpansBirth ? birthJDUT : pdStart;

        pratyantardashas.push({
          mdLord: lord,
          adLord: adSpec.lord,
          lord: pdSpec.lord,
          abbr: PLANET_META[pdSpec.lord].abbr,
          startJD: pdStart,
          endJD: pdEnd,
          displayStartJD: pdDisplayStartJD,
          startDate: formatIsoDate(pdDisplayStartJD, utcOffsetHours),
          endDate: formatIsoDate(pdEnd, utcOffsetHours),
          durationYears: pdYears,
          durationDays: pdDays,
          elapsedBeforeBirth: pdElapsedBeforeBirth,
          spansBirth: pdSpansBirth,
        });

        pdOffsetYears = pdEndYears;
      }

      antardashas.push({
        mdLord: lord,
        lord: adSpec.lord,
        abbr: PLANET_META[adSpec.lord].abbr,
        startJD: adStart,
        endJD: adEnd,
        displayStartJD: adDisplayStartJD,
        startDate: formatIsoDate(adDisplayStartJD, utcOffsetHours),
        endDate: formatIsoDate(adEnd, utcOffsetHours),
        durationYears: adYears,
        durationDays: adDays,
        elapsedBeforeBirth: adElapsedBeforeBirth,
        spansBirth: adSpansBirth,
        pratyantardashas,
      });

      adOffsetYears = adEndYears;
    }

    mahadashas.push({
      index: i,
      lord,
      abbr: PLANET_META[lord].abbr,
      fullYears: years,
      effectiveYears: i === 0 ? balanceYears : years,
      startJD: mStartEffective,
      endJD: mEndJD,
      startDate: formatIsoDate(mStartEffective, utcOffsetHours),
      endDate: formatIsoDate(mEndJD, utcOffsetHours),
      isBirthMD: i === 0,
      antardashas,
    });

    mdOffsetYears = mEndYears;
  }

  return {
    yearMode,
    yearLengthDays,
    birthJDUT,
    utcOffsetHours,
    nakshatra28Name: seg.name,
    isAbhijit: seg.name === 'Abhijit',
    startLord: startSpec.lord,
    balanceYears,
    balanceLabel: formatDurationYMD(balanceYears),
    applicability: evaluateAshtottariApplicability(chart),
    mahadashas,
  };
}

export function findActiveAshtottariAtJD(
  res: AshtottariEngineResult,
  targetJDUT: number
): ActiveAshtottariPointer | null {
  for (const md of res.mahadashas) {
    if (targetJDUT >= md.startJD && targetJDUT < md.endJD) {
      for (const ad of md.antardashas) {
        if (!ad.elapsedBeforeBirth && targetJDUT >= ad.displayStartJD && targetJDUT < ad.endJD) {
          const pd =
            ad.pratyantardashas.find(
              (p) => !p.elapsedBeforeBirth && targetJDUT >= p.displayStartJD && targetJDUT < p.endJD
            ) ?? ad.pratyantardashas[0];
          return { mdIndex: md.index, md, ad, pd };
        }
      }
    }
  }
  return null;
}

// ===========================================================================
// D. YOGINI DASHA (36 YEARS — 8-YOGINI CYCLE)
// ===========================================================================

export interface YoginiSpec {
  name: string;
  lord: PlanetId;
  years: number;
  nature: 'Shubha' | 'Ashubha' | 'Mixed';
}

export const YOGINI_ORDER: ReadonlyArray<YoginiSpec> = [
  { name: 'Mangala', lord: 'Moon', years: 1, nature: 'Shubha' },
  { name: 'Pingala', lord: 'Sun', years: 2, nature: 'Ashubha' },
  { name: 'Dhanya', lord: 'Jupiter', years: 3, nature: 'Shubha' },
  { name: 'Bhramari', lord: 'Mars', years: 4, nature: 'Ashubha' },
  { name: 'Bhadrika', lord: 'Mercury', years: 5, nature: 'Shubha' },
  { name: 'Ulka', lord: 'Saturn', years: 6, nature: 'Ashubha' },
  { name: 'Siddha', lord: 'Venus', years: 7, nature: 'Shubha' },
  { name: 'Sankata', lord: 'Rahu', years: 8, nature: 'Ashubha' },
];

export interface YoginiPD {
  mdYogini: string;
  adYogini: string;
  yogini: string;
  lord: PlanetId;
  abbr: string;
  startJD: number;
  endJD: number;
  displayStartJD: number;
  startDate: string;
  endDate: string;
  durationYears: number;
  durationDays: number;
  elapsedBeforeBirth: boolean;
  spansBirth: boolean;
}

export interface YoginiAD {
  mdYogini: string;
  yogini: string;
  lord: PlanetId;
  abbr: string;
  startJD: number;
  endJD: number;
  displayStartJD: number;
  startDate: string;
  endDate: string;
  durationYears: number;
  durationDays: number;
  elapsedBeforeBirth: boolean;
  spansBirth: boolean;
  pratyantardashas: YoginiPD[];
}

export interface YoginiMD {
  index: number;
  cycle: number; // 1..4 (36y cycles)
  yogini: string;
  lord: PlanetId;
  abbr: string;
  nature: 'Shubha' | 'Ashubha' | 'Mixed';
  fullYears: number;
  effectiveYears: number;
  startJD: number;
  endJD: number;
  startDate: string;
  endDate: string;
  isBirthMD: boolean;
  antardashas: YoginiAD[];
}

export interface YoginiEngineResult {
  yearMode: MultiDashaYearMode;
  yearLengthDays: number;
  birthJDUT: number;
  utcOffsetHours: number;
  birthNakshatra: string;
  startYogini: string;
  startLord: PlanetId;
  balanceYears: number;
  balanceLabel: string;
  mahadashas: YoginiMD[];
}

export interface ActiveYoginiPointer {
  mdIndex: number;
  md: YoginiMD;
  ad: YoginiAD;
  pd: YoginiPD;
}

export function computeYoginiEngine(
  chart: ChartCalculationResult,
  yearMode: MultiDashaYearMode = 'tithi'
): YoginiEngineResult {
  const yearLengthDays = getYearLengthDays(yearMode);
  const birthJDUT = chart.julianDayUT;
  const utcOffsetHours = chart.input.utcOffset;
  const moonLon = normalize360(chart.planets[1].longitude);

  const nakSpan = 360 / 27;
  const nakIndex0 = Math.floor(moonLon / nakSpan) % 27;
  const janmaNakshatra1 = nakIndex0 + 1; // 1..27
  const elapsedFraction = (moonLon - nakIndex0 * nakSpan) / nakSpan;
  const remainingFraction = 1 - elapsedFraction;

  // (JanmaNakshatra + 3) % 8 in 1..8 (0 => 8th Sankata); 0-based index = (janmaNakshatra1 + 2) % 8
  const startOrderIdx = (janmaNakshatra1 + 2) % 8;
  const startSpec = YOGINI_ORDER[startOrderIdx];
  const balanceYears = startSpec.years * remainingFraction;

  const clock = createDashaClock(chart, yearMode);

  const mahadashas: YoginiMD[] = [];
  let mdOffsetYears = -startSpec.years * elapsedFraction;
  // 4 cycles = 32 MDs (~144 years coverage)
  const totalMDs = 32;

  for (let i = 0; i < totalMDs; i++) {
    const orderIdx = (startOrderIdx + i) % 8;
    const spec = YOGINI_ORDER[orderIdx];
    const mStartYears = mdOffsetYears;
    const mEndYears = mStartYears + spec.years;
    const mStartTheoretical = clock(mStartYears);
    const mEndJD = clock(mEndYears);
    const mStartEffective = i === 0 ? birthJDUT : mStartTheoretical;

    const antardashas: YoginiAD[] = [];
    let adOffsetYears = mStartYears;

    for (let j = 0; j < 8; j++) {
      const adIdx = (orderIdx + j) % 8;
      const adSpec = YOGINI_ORDER[adIdx];
      const adYears = (spec.years * adSpec.years) / 36;
      const adStartYears = adOffsetYears;
      const adEndYears = adStartYears + adYears;
      const adStart = clock(adStartYears);
      const adEnd = clock(adEndYears);
      const adDays = adEnd - adStart;
      const adElapsedBeforeBirth = i === 0 && adEnd <= birthJDUT;
      const adSpansBirth = i === 0 && adStart < birthJDUT && adEnd > birthJDUT;
      const adDisplayStartJD = adSpansBirth ? birthJDUT : adStart;

      const pratyantardashas: YoginiPD[] = [];
      let pdOffsetYears = adStartYears;

      for (let k = 0; k < 8; k++) {
        const pdIdx = (adIdx + k) % 8;
        const pdSpec = YOGINI_ORDER[pdIdx];
        const pdYears = (adYears * pdSpec.years) / 36;
        const pdStartYears = pdOffsetYears;
        const pdEndYears = pdStartYears + pdYears;
        const pdStart = clock(pdStartYears);
        const pdEnd = clock(pdEndYears);
        const pdDays = pdEnd - pdStart;
        const pdElapsedBeforeBirth = i === 0 && pdEnd <= birthJDUT;
        const pdSpansBirth = i === 0 && pdStart < birthJDUT && pdEnd > birthJDUT;
        const pdDisplayStartJD = pdSpansBirth ? birthJDUT : pdStart;

        pratyantardashas.push({
          mdYogini: spec.name,
          adYogini: adSpec.name,
          yogini: pdSpec.name,
          lord: pdSpec.lord,
          abbr: PLANET_META[pdSpec.lord].abbr,
          startJD: pdStart,
          endJD: pdEnd,
          displayStartJD: pdDisplayStartJD,
          startDate: formatIsoDate(pdDisplayStartJD, utcOffsetHours),
          endDate: formatIsoDate(pdEnd, utcOffsetHours),
          durationYears: pdYears,
          durationDays: pdDays,
          elapsedBeforeBirth: pdElapsedBeforeBirth,
          spansBirth: pdSpansBirth,
        });

        pdOffsetYears = pdEndYears;
      }

      antardashas.push({
        mdYogini: spec.name,
        yogini: adSpec.name,
        lord: adSpec.lord,
        abbr: PLANET_META[adSpec.lord].abbr,
        startJD: adStart,
        endJD: adEnd,
        displayStartJD: adDisplayStartJD,
        startDate: formatIsoDate(adDisplayStartJD, utcOffsetHours),
        endDate: formatIsoDate(adEnd, utcOffsetHours),
        durationYears: adYears,
        durationDays: adDays,
        elapsedBeforeBirth: adElapsedBeforeBirth,
        spansBirth: adSpansBirth,
        pratyantardashas,
      });

      adOffsetYears = adEndYears;
    }

    mahadashas.push({
      index: i,
      cycle: Math.floor(i / 8) + 1,
      yogini: spec.name,
      lord: spec.lord,
      abbr: PLANET_META[spec.lord].abbr,
      nature: spec.nature,
      fullYears: spec.years,
      effectiveYears: i === 0 ? balanceYears : spec.years,
      startJD: mStartEffective,
      endJD: mEndJD,
      startDate: formatIsoDate(mStartEffective, utcOffsetHours),
      endDate: formatIsoDate(mEndJD, utcOffsetHours),
      isBirthMD: i === 0,
      antardashas,
    });

    mdOffsetYears = mEndYears;
  }

  return {
    yearMode,
    yearLengthDays,
    birthJDUT,
    utcOffsetHours,
    birthNakshatra: NAKSHATRA_LIST[nakIndex0].name,
    startYogini: startSpec.name,
    startLord: startSpec.lord,
    balanceYears,
    balanceLabel: formatDurationYMD(balanceYears),
    mahadashas,
  };
}

export function findActiveYoginiAtJD(
  res: YoginiEngineResult,
  targetJDUT: number
): ActiveYoginiPointer | null {
  for (const md of res.mahadashas) {
    if (targetJDUT >= md.startJD && targetJDUT < md.endJD) {
      for (const ad of md.antardashas) {
        if (!ad.elapsedBeforeBirth && targetJDUT >= ad.displayStartJD && targetJDUT < ad.endJD) {
          const pd =
            ad.pratyantardashas.find(
              (p) => !p.elapsedBeforeBirth && targetJDUT >= p.displayStartJD && targetJDUT < p.endJD
            ) ?? ad.pratyantardashas[0];
          return { mdIndex: md.index, md, ad, pd };
        }
      }
    }
  }
  return null;
}

// ===========================================================================
// E. JAIMINI CHARA DASHA (modCharaJha [DEFAULT] + K.N. RAO SIGN-BASED)
// ===========================================================================

export type CharaDashaScheme = 'vinayjha' | 'knrao';

const DIRECT_CHARA_SIGNS = new Set<number>([0, 1, 2, 6, 7, 8]); // Ari, Tau, Gem, Lib, Sco, Sag

const EXALTATION_SIGN: Record<PlanetId, number> = {
  Sun: 0,      // Aries
  Moon: 1,     // Taurus
  Mars: 9,     // Capricorn
  Mercury: 5,  // Virgo
  Jupiter: 3,  // Cancer
  Venus: 11,   // Pisces
  Saturn: 6,   // Libra
  Rahu: 1,     // Taurus
  Ketu: 7,     // Scorpio
};

const DEBILITATION_SIGN: Record<PlanetId, number> = {
  Sun: 6,      // Libra
  Moon: 7,     // Scorpio
  Mars: 3,     // Cancer
  Mercury: 11, // Pisces
  Jupiter: 9,  // Capricorn
  Venus: 5,    // Virgo
  Saturn: 0,   // Aries
  Rahu: 7,     // Scorpio
  Ketu: 1,     // Taurus
};

export interface JaiminiKarakaRow {
  code: 'AK' | 'AmK' | 'BK' | 'MK' | 'PK' | 'GK' | 'DK';
  title: string;
  planetId: PlanetId;
  abbr: string;
  signIndex: number;
  signName: string;
  degreeInSign: number;
  rashiHouse: number;
}

export interface CharaDashaAD {
  mdSignIndex: number;
  signIndex: number;
  signName: string;
  signSanskrit: string;
  startJD: number;
  endJD: number;
  startDate: string;
  endDate: string;
  durationYears: number;
  durationDays: number;
}

export interface CharaDashaMD {
  index: number;
  cycle: number; // 1 or 2
  signIndex: number;
  signName: string;
  signSanskrit: string;
  activeLord: PlanetId;
  lordSignIndex: number;
  lordSignName: string;
  lordNote: string;
  countDirection: 'Direct' | 'Reverse';
  baseYears: number;
  dignityModifier: number; // -1, 0, +1
  dignityNote: string;
  years: number;
  adStartSignName?: string;
  adRuleNote?: string;
  startJD: number;
  endJD: number;
  startDate: string;
  endDate: string;
  antardashas: CharaDashaAD[];
}

export interface CharaDashaEngineResult {
  scheme: CharaDashaScheme;
  yearMode: MultiDashaYearMode;
  yearLengthDays: number;
  birthJDUT: number;
  utcOffsetHours: number;
  lagnaSignIndex: number;
  lagnaSignName: string;
  ninthSignIndex: number;
  ninthSignName: string;
  sequenceDirection: 'Direct' | 'Reverse';
  totalCycleYears: number;
  karakas: JaiminiKarakaRow[];
  mahadashas: CharaDashaMD[];
}

export interface ActiveCharaPointer {
  mdIndex: number;
  md: CharaDashaMD;
  ad: CharaDashaAD;
}

const SEVEN_KARAKA_LABELS: ReadonlyArray<{
  code: JaiminiKarakaRow['code'];
  title: string;
}> = [
  { code: 'AK', title: 'Atmakaraka' },
  { code: 'AmK', title: 'Amatyakaraka' },
  { code: 'BK', title: 'Bhratrikaraka' },
  { code: 'MK', title: 'Matrikaraka' },
  { code: 'PK', title: 'Putrakaraka' },
  { code: 'GK', title: 'Gnatikaraka' },
  { code: 'DK', title: 'Darakaraka' },
];

const SEVEN_CLASSICAL_IDS: ReadonlyArray<PlanetId> = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
];

function computeSevenKarakas(chart: ChartCalculationResult): JaiminiKarakaRow[] {
  const ascSign = chart.ascendant.signIndex;
  const sorted = chart.planets
    .filter((p) => SEVEN_CLASSICAL_IDS.includes(p.id))
    .slice()
    .sort((a, b) => b.degreeInSign - a.degreeInSign);

  return sorted.map((p, idx) => ({
    code: SEVEN_KARAKA_LABELS[idx].code,
    title: SEVEN_KARAKA_LABELS[idx].title,
    planetId: p.id,
    abbr: p.abbr,
    signIndex: p.signIndex,
    signName: p.signName,
    degreeInSign: p.degreeInSign,
    rashiHouse: ((p.signIndex - ascSign + 12) % 12) + 1,
  }));
}

/** Jaimini Rashi Drishti: does `fromSign` aspect `targetSign`? */
function hasJaiminiRashiDrishti(fromSign: number, targetSign: number): boolean {
  if (fromSign === targetSign) return false;
  const modFrom = fromSign % 3; // 0=Chara, 1=Sthira, 2=Dvisvabhava
  const modTo = targetSign % 3;
  if (modFrom === 0) {
    return modTo === 1 && targetSign !== (fromSign + 1) % 12;
  }
  if (modFrom === 1) {
    return modTo === 0 && targetSign !== (fromSign + 11) % 12;
  }
  return modTo === 2;
}

/** Sign modality strength rank: Dvisvabhava (2) > Sthira (1) > Chara (0) */
function getModalityRank(signIndex: number): number {
  const m = signIndex % 3;
  return m === 2 ? 3 : m === 1 ? 2 : 1;
}

function getSignOwnLords(signIndex: number): PlanetId[] {
  if (signIndex === 7) return ['Mars', 'Ketu'];
  if (signIndex === 10) return ['Saturn', 'Rahu'];
  return [RASHI_LORDS_0_11[signIndex]];
}

/** Resolve stronger dual lord for Scorpio (Mars/Ketu) or Aquarius (Saturn/Rahu) per K.N. Rao */
function resolveStrongerDualLordKnRao(
  signIndex: 7 | 10,
  planetsById: Record<PlanetId, PlanetPosition>,
  planetsPerSign: Record<number, number>
): { lord: PlanetId; note: string; bothInOwnSign: boolean } {
  const p1Id: PlanetId = signIndex === 7 ? 'Mars' : 'Saturn';
  const p2Id: PlanetId = signIndex === 7 ? 'Ketu' : 'Rahu';
  const p1 = planetsById[p1Id];
  const p2 = planetsById[p2Id];

  const p1InSign = p1.signIndex === signIndex;
  const p2InSign = p2.signIndex === signIndex;

  if (p1InSign && p2InSign) {
    return {
      lord: p1Id,
      note: `Both ${p1Id} & ${p2Id} in own sign (12y)`,
      bothInOwnSign: true,
    };
  }
  if (p1InSign && !p2InSign) {
    return {
      lord: p2Id,
      note: `${p1Id} in own sign · ${p2Id} counts outside`,
      bothInOwnSign: false,
    };
  }
  if (!p1InSign && p2InSign) {
    return {
      lord: p1Id,
      note: `${p2Id} in own sign · ${p1Id} counts outside`,
      bothInOwnSign: false,
    };
  }

  const c1 = planetsPerSign[p1.signIndex] ?? 1;
  const c2 = planetsPerSign[p2.signIndex] ?? 1;
  if (c1 !== c2) {
    const winner = c1 > c2 ? p1Id : p2Id;
    return {
      lord: winner,
      note: `${winner} stronger (${Math.max(c1, c2)} vs ${Math.min(c1, c2)} planets in sign)`,
      bothInOwnSign: false,
    };
  }

  const d1 = p1.degreeInSign;
  const d2 = 30 - p2.degreeInSign;
  if (Math.abs(d1 - d2) > 1e-6) {
    const winner = d1 > d2 ? p1Id : p2Id;
    return {
      lord: winner,
      note: `${winner} higher degree (${d1.toFixed(1)}° vs ${d2.toFixed(1)}°)`,
      bothInOwnSign: false,
    };
  }

  return {
    lord: p1Id,
    note: `Classical lord ${p1Id}`,
    bothInOwnSign: false,
  };
}

/**
 * Exact modCharaJha dual-lord resolution (Scorpio: Mars/Ketu; Aquarius: Saturn/Rahu):
 * 1. Both co-lords in dasha sign -> 12y
 * 2. One co-lord in dasha sign -> pick the one outside
 * 3. Only one co-lord exalted (Mars in Cap, Saturn in Lib, Rahu in Tau) -> pick exalted
 * 4. More same-sign companions (all 9 planets)
 * 5. Sign modality: Dvisvabhava > Sthira > Chara
 * 6. Higher unadjusted base duration
 */
function resolveStrongerDualLordVinayJha(
  signIndex: 7 | 10,
  planetsById: Record<PlanetId, PlanetPosition>,
  planetsPerSign: Record<number, number>
): { lord: PlanetId; note: string; bothInOwnSign: boolean } {
  const p1Id: PlanetId = signIndex === 7 ? 'Mars' : 'Saturn';
  const p2Id: PlanetId = signIndex === 7 ? 'Ketu' : 'Rahu';
  const p1 = planetsById[p1Id];
  const p2 = planetsById[p2Id];

  const p1InSign = p1.signIndex === signIndex;
  const p2InSign = p2.signIndex === signIndex;

  if (p1InSign && p2InSign) {
    return {
      lord: p1Id,
      note: `Both ${p1Id} & ${p2Id} in own sign (12y)`,
      bothInOwnSign: true,
    };
  }
  if (p1InSign && !p2InSign) {
    return {
      lord: p2Id,
      note: `${p1Id} in own sign · ${p2Id} chosen outside`,
      bothInOwnSign: false,
    };
  }
  if (!p1InSign && p2InSign) {
    return {
      lord: p1Id,
      note: `${p2Id} in own sign · ${p1Id} chosen outside`,
      bothInOwnSign: false,
    };
  }

  // 3. Only one co-lord exalted (Mars in Cap=9, Saturn in Lib=6, Rahu in Tau=1)
  const isCoLordExalted = (id: PlanetId, s: number): boolean =>
    (id === 'Mars' && s === 9) ||
    (id === 'Saturn' && s === 6) ||
    (id === 'Rahu' && s === 1);
  const ex1 = isCoLordExalted(p1Id, p1.signIndex);
  const ex2 = isCoLordExalted(p2Id, p2.signIndex);
  if (ex1 !== ex2) {
    const winner = ex1 ? p1Id : p2Id;
    return {
      lord: winner,
      note: `${winner} exalted (modCharaJha Rule 3)`,
      bothInOwnSign: false,
    };
  }

  // 4. More same-sign companions (counting all 9 planets)
  const comp1 = (planetsPerSign[p1.signIndex] ?? 1) - 1;
  const comp2 = (planetsPerSign[p2.signIndex] ?? 1) - 1;
  if (comp1 !== comp2) {
    const winner = comp1 > comp2 ? p1Id : p2Id;
    return {
      lord: winner,
      note: `${winner} has more companions (${Math.max(comp1, comp2)} vs ${Math.min(comp1, comp2)})`,
      bothInOwnSign: false,
    };
  }

  // 5. Sign modality: Dvisvabhava > Sthira > Chara
  const mod1 = getModalityRank(p1.signIndex);
  const mod2 = getModalityRank(p2.signIndex);
  if (mod1 !== mod2) {
    const winner = mod1 > mod2 ? p1Id : p2Id;
    return {
      lord: winner,
      note: `${winner} in stronger modality (${RASHI_NAMES[winner === p1Id ? p1.signIndex : p2.signIndex].en})`,
      bothInOwnSign: false,
    };
  }

  // 6. Higher unadjusted base duration
  const dir = DIRECT_CHARA_SIGNS.has(signIndex) ? 1 : -1;
  const baseFor = (lordSign: number): number => {
    const raw = (((dir * (lordSign - signIndex)) % 12) + 12) % 12;
    return raw === 0 ? 12 : raw;
  };
  const b1 = baseFor(p1.signIndex);
  const b2 = baseFor(p2.signIndex);
  if (b1 !== b2) {
    const winner = b1 > b2 ? p1Id : p2Id;
    return {
      lord: winner,
      note: `${winner} yields longer base span (${Math.max(b1, b2)}y vs ${Math.min(b1, b2)}y)`,
      bothInOwnSign: false,
    };
  }

  return {
    lord: p1Id,
    note: `Classical lord ${p1Id}`,
    bothInOwnSign: false,
  };
}

/**
 * Exact modCharaJha 5-step stronger-sign comparison between Parent Sign (sA) and 7th Sign (sB)
 * for Narayana-style Antardashas.
 */
function pickStrongerSignNarayana(
  sA: number,
  sB: number,
  planets: PlanetPosition[],
  planetsById: Record<PlanetId, PlanetPosition>,
  planetsPerSign: Record<number, number>
): { winner: number; reason: string } {
  // 1. Occupant count (all 9 planets)
  const occA = planetsPerSign[sA] ?? 0;
  const occB = planetsPerSign[sB] ?? 0;
  if (occA !== occB) {
    const winner = occA > occB ? sA : sB;
    return {
      winner,
      reason: `${RASHI_NAMES[winner].en} stronger (${Math.max(occA, occB)} vs ${Math.min(occA, occB)} occupants)`,
    };
  }

  // 2. Rashi Drishti / conjunction count from Mercury, Jupiter, and own lord(s)
  const countBeneficAndLordSupport = (s: number): number => {
    const supporters = new Set<PlanetId>(['Mercury', 'Jupiter', ...getSignOwnLords(s)]);
    let score = 0;
    for (const pid of supporters) {
      const pSign = planetsById[pid].signIndex;
      if (pSign === s || hasJaiminiRashiDrishti(pSign, s)) {
        score += 1;
      }
    }
    return score;
  };
  const supA = countBeneficAndLordSupport(sA);
  const supB = countBeneficAndLordSupport(sB);
  if (supA !== supB) {
    const winner = supA > supB ? sA : sB;
    return {
      winner,
      reason: `${RASHI_NAMES[winner].en} stronger (Me/Ju/Lord aspect/conjunction ${Math.max(supA, supB)} vs ${Math.min(supA, supB)})`,
    };
  }

  // 3. Exalted occupant present
  const hasExaltedIn = (s: number): boolean =>
    planets.some((p) => p.signIndex === s && EXALTATION_SIGN[p.id] === s);
  const exA = hasExaltedIn(sA);
  const exB = hasExaltedIn(sB);
  if (exA !== exB) {
    const winner = exA ? sA : sB;
    return {
      winner,
      reason: `${RASHI_NAMES[winner].en} stronger (exalted occupant)`,
    };
  }

  // 4. Lord in opposite odd/even sign parity
  const getPrimaryLord = (s: number): PlanetId => {
    if (s === 7 || s === 10) {
      return resolveStrongerDualLordVinayJha(s, planetsById, planetsPerSign).lord;
    }
    return RASHI_LORDS_0_11[s];
  };
  const lordA = getPrimaryLord(sA);
  const lordB = getPrimaryLord(sB);
  const oppA = (planetsById[lordA].signIndex % 2) !== (sA % 2);
  const oppB = (planetsById[lordB].signIndex % 2) !== (sB % 2);
  if (oppA !== oppB) {
    const winner = oppA ? sA : sB;
    return {
      winner,
      reason: `${RASHI_NAMES[winner].en} stronger (lord in opposite odd/even parity)`,
    };
  }

  // 5. Lord's degree-in-sign (30 - deg for Rahu/Ketu)
  const effDeg = (id: PlanetId): number => {
    const d = planetsById[id].degreeInSign;
    return id === 'Rahu' || id === 'Ketu' ? 30 - d : d;
  };
  const degA = effDeg(lordA);
  const degB = effDeg(lordB);
  const winner = degA >= degB ? sA : sB;
  return {
    winner,
    reason: `${RASHI_NAMES[winner].en} stronger (lord degree ${Math.max(degA, degB).toFixed(1)}° vs ${Math.min(degA, degB).toFixed(1)}°)`,
  };
}

/** Generate 12-sign Narayana-style AD sequence from stronger sign */
function buildNarayanaAdOrder(strongerSign: number): number[] {
  const dir = strongerSign % 2 === 0 ? 1 : -1; // odd sign (0-based even) = +1, even sign = -1
  const modality = strongerSign % 3; // 0=Chara, 1=Sthira, 2=Dvisvabhava
  const seq: number[] = [];
  for (let k = 0; k < 12; k++) {
    let step: number;
    if (modality === 0) {
      step = k;
    } else if (modality === 1) {
      step = 5 * k;
    } else {
      step = 4 * Math.floor(k / 4) + 3 * (k % 4);
    }
    seq.push((((strongerSign + dir * step) % 12) + 12) % 12);
  }
  return seq;
}

export function computeCharaDashaEngine(
  chart: ChartCalculationResult,
  yearMode: MultiDashaYearMode = 'tithi',
  scheme: CharaDashaScheme = 'vinayjha'
): CharaDashaEngineResult {
  const yearLengthDays = getYearLengthDays(yearMode);
  const birthJDUT = chart.julianDayUT;
  const utcOffsetHours = chart.input.utcOffset;
  const clock = createDashaClock(chart, yearMode);

  const lagnaSignIndex = chart.ascendant.signIndex;
  const ninthSignIndex =
    scheme === 'vinayjha'
      ? (chart.bhavaCusps[8]?.signIndex ?? (lagnaSignIndex + 8) % 12)
      : (lagnaSignIndex + 8) % 12;
  const isSequenceDirect = DIRECT_CHARA_SIGNS.has(ninthSignIndex);
  const sequenceDirection: 'Direct' | 'Reverse' = isSequenceDirect ? 'Direct' : 'Reverse';

  const planetsById = {} as Record<PlanetId, PlanetPosition>;
  const planetsPerSign: Record<number, number> = {};
  for (let s = 0; s < 12; s++) planetsPerSign[s] = 0;
  for (const p of chart.planets) {
    planetsById[p.id] = p;
    planetsPerSign[p.signIndex] = (planetsPerSign[p.signIndex] ?? 0) + 1;
  }

  const karakas = computeSevenKarakas(chart);

  // 12-sign sequence starting from Lagna stepping +1 or -1 by 9th sign polarity
  const signOrder: number[] = [];
  for (let i = 0; i < 12; i++) {
    signOrder.push(
      isSequenceDirect ? (lagnaSignIndex + i) % 12 : (lagnaSignIndex - i + 12) % 12
    );
  }

  // Precompute Cycle 1 sign specs so Cycle 2 in modCharaJha uses exact (12 - Y) years (total 144y)
  const cycle1Specs = signOrder.map((signIndex) => {
    let activeLord: PlanetId;
    let lordNote: string;
    let forceOwn12 = false;

    if (signIndex === 7 || signIndex === 10) {
      const dual =
        scheme === 'vinayjha'
          ? resolveStrongerDualLordVinayJha(signIndex, planetsById, planetsPerSign)
          : resolveStrongerDualLordKnRao(signIndex, planetsById, planetsPerSign);
      activeLord = dual.lord;
      lordNote = dual.note;
      forceOwn12 = dual.bothInOwnSign;
    } else {
      activeLord = RASHI_LORDS_0_11[signIndex];
      lordNote = `Lord: ${activeLord}`;
    }

    const lordPos = planetsById[activeLord];
    const lordSignIndex = lordPos.signIndex;
    const isSignDirect = DIRECT_CHARA_SIGNS.has(signIndex);
    const dir = isSignDirect ? 1 : -1;
    const countDirection: 'Direct' | 'Reverse' = isSignDirect ? 'Direct' : 'Reverse';

    let baseYears: number;
    let dignityModifier = 0;
    let dignityNote = '';

    if (forceOwn12 || lordSignIndex === signIndex) {
      baseYears = 12;
      dignityNote = 'Own Sign (12y)';
    } else {
      const raw = (((dir * (lordSignIndex - signIndex)) % 12) + 12) % 12;
      baseYears = raw === 0 ? 12 : raw;

      if (scheme === 'vinayjha') {
        // Exact modCharaJha ±1 Dignity Rule: ONLY on Scorpio (7) & Aquarius (10)
        if (signIndex === 7 || signIndex === 10) {
          if (activeLord === 'Mars') {
            if (lordSignIndex === 9) {
              dignityModifier = 1;
              dignityNote = '+1y Mars Exalted (Cap)';
            } else if (lordSignIndex === 3) {
              dignityModifier = -1;
              dignityNote = '−1y Mars Debilitated (Can)';
            }
          } else if (activeLord === 'Saturn') {
            if (lordSignIndex === 6) {
              dignityModifier = 1;
              dignityNote = '+1y Saturn Exalted (Lib)';
            } else if (lordSignIndex === 0) {
              dignityModifier = -1;
              dignityNote = '−1y Saturn Debilitated (Ari)';
            }
          } else if (activeLord === 'Rahu') {
            if (lordSignIndex === 1) {
              dignityModifier = 1;
              dignityNote = '+1y Rahu Exalted (Tau)';
            } else if (lordSignIndex === 7) {
              dignityModifier = -1;
              dignityNote = '−1y Rahu Debilitated (Sco)';
            }
          } else if (activeLord === 'Ketu') {
            if (lordSignIndex === 1) {
              dignityModifier = -1;
              dignityNote = '−1y Ketu Debilitated (Tau)';
            }
          }
        }
      } else {
        if (EXALTATION_SIGN[activeLord] === lordSignIndex) {
          dignityModifier = 1;
          dignityNote = '+1y Exalted';
        } else if (DEBILITATION_SIGN[activeLord] === lordSignIndex) {
          dignityModifier = -1;
          dignityNote = '−1y Debilitated';
        }
      }
    }

    const cycle1Years = Math.min(12, Math.max(1, baseYears + dignityModifier));
    return {
      signIndex,
      activeLord,
      lordSignIndex,
      lordNote,
      isSignDirect,
      countDirection,
      baseYears,
      dignityModifier,
      dignityNote,
      cycle1Years,
    };
  });

  const mahadashas: CharaDashaMD[] = [];
  let mdOffsetYears = 0;
  let mdIdx = 0;

  for (let cycle = 1; cycle <= 2; cycle++) {
    for (const spec of cycle1Specs) {
      const finalYears =
        scheme === 'vinayjha' && cycle === 2
          ? Math.max(0, 12 - spec.cycle1Years)
          : spec.cycle1Years;

      const mdStartYears = mdOffsetYears;
      const mdEndYears = mdStartYears + finalYears;
      const mdStartJD = clock(mdStartYears);
      const mdEndJD = clock(mdEndYears);

      const antardashas: CharaDashaAD[] = [];
      let adStartSignName: string | undefined;
      let adRuleNote: string | undefined;

      if (finalYears > 0) {
        let adOrder: number[];
        if (scheme === 'vinayjha') {
          const seventhSign = (spec.signIndex + 6) % 12;
          const strong = pickStrongerSignNarayana(
            spec.signIndex,
            seventhSign,
            chart.planets,
            planetsById,
            planetsPerSign
          );
          adOrder = buildNarayanaAdOrder(strong.winner);
          adStartSignName = RASHI_NAMES[strong.winner].en;
          adRuleNote = strong.reason;
        } else {
          adOrder = [];
          for (let j = 1; j <= 12; j++) {
            adOrder.push(
              spec.isSignDirect
                ? (spec.signIndex + j) % 12
                : (spec.signIndex - j + 12) % 12
            );
          }
        }

        const adYears = finalYears / 12;
        let adOffsetYears = mdStartYears;
        for (const adSignIndex of adOrder) {
          const adStart = clock(adOffsetYears);
          const adEnd = clock(adOffsetYears + adYears);
          antardashas.push({
            mdSignIndex: spec.signIndex,
            signIndex: adSignIndex,
            signName: RASHI_NAMES[adSignIndex].en,
            signSanskrit: RASHI_NAMES[adSignIndex].sa,
            startJD: adStart,
            endJD: adEnd,
            startDate: formatIsoDate(adStart, utcOffsetHours),
            endDate: formatIsoDate(adEnd, utcOffsetHours),
            durationYears: adYears,
            durationDays: adEnd - adStart,
          });
          adOffsetYears += adYears;
        }
      }

      mahadashas.push({
        index: mdIdx,
        cycle,
        signIndex: spec.signIndex,
        signName: RASHI_NAMES[spec.signIndex].en,
        signSanskrit: RASHI_NAMES[spec.signIndex].sa,
        activeLord: spec.activeLord,
        lordSignIndex: spec.lordSignIndex,
        lordSignName: RASHI_NAMES[spec.lordSignIndex].en,
        lordNote: spec.lordNote,
        countDirection: spec.countDirection,
        baseYears: cycle === 2 && scheme === 'vinayjha' ? 12 - spec.cycle1Years : spec.baseYears,
        dignityModifier: cycle === 2 && scheme === 'vinayjha' ? 0 : spec.dignityModifier,
        dignityNote:
          cycle === 2 && scheme === 'vinayjha'
            ? `Cycle 2 complement (12 − ${spec.cycle1Years}y)`
            : spec.dignityNote,
        years: finalYears,
        adStartSignName,
        adRuleNote,
        startJD: mdStartJD,
        endJD: mdEndJD,
        startDate: formatIsoDate(mdStartJD, utcOffsetHours),
        endDate: formatIsoDate(mdEndJD, utcOffsetHours),
        antardashas,
      });

      mdIdx += 1;
      mdOffsetYears = mdEndYears;
    }
  }

  return {
    scheme,
    yearMode,
    yearLengthDays,
    birthJDUT,
    utcOffsetHours,
    lagnaSignIndex,
    lagnaSignName: RASHI_NAMES[lagnaSignIndex].en,
    ninthSignIndex,
    ninthSignName: RASHI_NAMES[ninthSignIndex].en,
    sequenceDirection,
    totalCycleYears: mdOffsetYears,
    karakas,
    mahadashas,
  };
}

export function findActiveCharaAtJD(
  res: CharaDashaEngineResult,
  targetJDUT: number
): ActiveCharaPointer | null {
  for (const md of res.mahadashas) {
    if (md.years > 0 && targetJDUT >= md.startJD && targetJDUT < md.endJD) {
      const ad =
        md.antardashas.find((a) => targetJDUT >= a.startJD && targetJDUT < a.endJD) ??
        md.antardashas[0];
      if (!ad) continue;
      return { mdIndex: md.index, md, ad };
    }
  }
  return null;
}

// ===========================================================================
// UNIFIED MULTI-DASHA BUNDLE & EVENT DATE ANALYZER
// ===========================================================================

export interface MultiDashaBundle {
  yearMode: MultiDashaYearMode;
  charaScheme: CharaDashaScheme;
  vimshottari: VimshottariEngineResult;
  kalachakra: KalachakraEngineResult;
  ashtottari: AshtottariEngineResult;
  yogini: YoginiEngineResult;
  chara: CharaDashaEngineResult;
}

export interface EventDateSnapshot {
  isoDate: string;
  targetJDUT: number;
  ageYears: number | null;
  isBeforeBirth: boolean;
  vimshottari: ActiveVimshottariPointer | null;
  kalachakra: ActiveKalachakraPointer | null;
  ashtottari: ActiveAshtottariPointer | null;
  yogini: ActiveYoginiPointer | null;
  chara: ActiveCharaPointer | null;
}

export function computeMultiDashaBundle(
  chart: ChartCalculationResult,
  yearMode: MultiDashaYearMode = 'tithi',
  taraShift = 1,
  kcdVarga: VargaId = 'D1',
  charaScheme: CharaDashaScheme = 'vinayjha'
): MultiDashaBundle {
  return {
    yearMode,
    charaScheme,
    vimshottari: computeVimshottariEngine(chart, yearMode, taraShift),
    kalachakra: computeKalachakraEngine(chart, yearMode, kcdVarga),
    ashtottari: computeAshtottariEngine(chart, yearMode),
    yogini: computeYoginiEngine(chart, yearMode),
    chara: computeCharaDashaEngine(chart, yearMode, charaScheme),
  };
}

export function evaluateEventDateSnapshot(
  bundle: MultiDashaBundle,
  isoDate: string,
  utcOffsetHours: number
): EventDateSnapshot {
  const targetJDUT = parseIsoDateToJDUT(isoDate, utcOffsetHours);
  const birthJDUT = bundle.vimshottari.birthJDUT;
  const isBeforeBirth = targetJDUT < birthJDUT;
  const ageYears = isBeforeBirth ? null : (targetJDUT - birthJDUT) / 365.2425;

  return {
    isoDate,
    targetJDUT,
    ageYears,
    isBeforeBirth,
    vimshottari: isBeforeBirth ? null : findActiveVimshottariAtJD(bundle.vimshottari, targetJDUT),
    kalachakra: isBeforeBirth ? null : findActiveKalachakraAtJD(bundle.kalachakra, targetJDUT),
    ashtottari: isBeforeBirth ? null : findActiveAshtottariAtJD(bundle.ashtottari, targetJDUT),
    yogini: isBeforeBirth ? null : findActiveYoginiAtJD(bundle.yogini, targetJDUT),
    chara: isBeforeBirth ? null : findActiveCharaAtJD(bundle.chara, targetJDUT),
  };
}
