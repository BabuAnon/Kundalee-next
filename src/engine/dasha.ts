/**
 * Vimshottari Dasha Engine (v0.3 — 5-Level Drill-Down & Shodashvarga Divisional Vimshottari)
 * Levels: Mahadasha -> Antardasha -> Pratyantardasha -> Sookshma -> Prana
 * Supports:
 * 1) 360-Tithi Lunar Year (354.367056 days — Surya Siddhanta / Vinay Jha default)
 * 2) 360-Day Savana Year
 * 3) 365.25-Day Solar Year
 * + Moon longitude from any of the 16 Parashari Shodashvarga charts (D1..D60)
 */

import {
  CLASSICAL_BHAGANAS,
  MAHAYUGA_CIVIL_DAYS,
  NAKSHATRA_LIST,
  PLANET_META,
  PlanetId,
  formatCivilDate,
  julianDayToDate,
  normalize360,
} from './suryaSiddhanta';
import { VargaId, computeVargaSign } from './vargas';

export type DashaYearType = 'tithi360' | 'savana360' | 'solar365';

export const SURYA_SIDDHANTA_TITHI_YEAR_DAYS =
  (360 * MAHAYUGA_CIVIL_DAYS) / ((CLASSICAL_BHAGANAS.moon - CLASSICAL_BHAGANAS.sun) * 30);

export const DASHA_YEAR_OPTIONS: Record<
  DashaYearType,
  { id: DashaYearType; label: string; shortLabel: string; days: number; note: string }
> = {
  tithi360: {
    id: 'tithi360',
    label: '360-Tithi Lunar Year',
    shortLabel: '360-Tithi (354.367d)',
    days: SURYA_SIDDHANTA_TITHI_YEAR_DAYS,
    note: 'Traditional Surya Siddhanta / Vinay Jha default',
  },
  savana360: {
    id: 'savana360',
    label: '360-Day Savana Year',
    shortLabel: 'Savana (360d)',
    days: 360.0,
    note: 'Classical 360 civil-day year',
  },
  solar365: {
    id: 'solar365',
    label: '365.25-Day Solar Year',
    shortLabel: 'Solar (365.25d)',
    days: 365.25,
    note: 'Julian / mean solar calendar year',
  },
};

export const VIMSHOTTARI_ORDER: ReadonlyArray<{ lord: PlanetId; years: number }> = [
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

export interface PranaDashaPeriod {
  mahadashaLord: PlanetId;
  antardashaLord: PlanetId;
  pratyantardashaLord: PlanetId;
  sookshmaLord: PlanetId;
  lord: PlanetId;
  abbr: string;
  sanskritName: string;
  startJD: number;
  endJD: number;
  displayStartJD: number;
  startDateTime: string;
  endDateTime: string;
  durationYears: number;
  durationDays: number;
  elapsedBeforeBirth: boolean;
  spansBirth: boolean;
}

export interface SookshmaDashaPeriod {
  mahadashaLord: PlanetId;
  antardashaLord: PlanetId;
  pratyantardashaLord: PlanetId;
  lord: PlanetId;
  abbr: string;
  sanskritName: string;
  startJD: number;
  endJD: number;
  displayStartJD: number;
  startDate: string;
  endDate: string;
  startDateTime: string;
  endDateTime: string;
  durationYears: number;
  durationDays: number;
  elapsedBeforeBirth: boolean;
  spansBirth: boolean;
}

export interface PratyantardashaPeriod {
  mahadashaLord: PlanetId;
  antardashaLord: PlanetId;
  lord: PlanetId;
  abbr: string;
  sanskritName: string;
  startJD: number;
  endJD: number;
  displayStartJD: number;
  startDate: string;
  endDate: string;
  durationYears: number;
  durationDays: number;
  elapsedBeforeBirth: boolean;
  spansBirth: boolean;
  isBirthMahadasha: boolean;
}

export interface AntardashaPeriod {
  mahadashaLord: PlanetId;
  lord: PlanetId;
  abbr: string;
  sanskritName: string;
  startJD: number;
  endJD: number;
  displayStartJD: number;
  startDate: string;
  endDate: string;
  durationYears: number;
  durationDays: number;
  elapsedBeforeBirth: boolean;
  spansBirth: boolean;
  pratyantardashas: PratyantardashaPeriod[];
}

export interface MahadashaPeriod {
  index: number;
  lord: PlanetId;
  abbr: string;
  sanskritName: string;
  fullYears: number;
  effectiveYears: number;
  theoreticalStartJD: number;
  startJD: number;
  endJD: number;
  startDate: string;
  endDate: string;
  isBirthDasha: boolean;
  antardashas: AntardashaPeriod[];
}

export interface VimshottariResult {
  vargaId: VargaId;
  effectiveMoonLongitude: number;
  yearType: DashaYearType;
  yearLengthDays: number;
  birthJDUT: number;
  utcOffsetHours: number;
  birthNakshatra: string;
  birthPada: number;
  birthLord: PlanetId;
  elapsedFraction: number;
  remainingFraction: number;
  balanceYears: number;
  balanceLabel: string;
  mahadashas: MahadashaPeriod[];
}

export interface ActiveDashaPointer {
  mahadashaIndex: number;
  antardashaLord: PlanetId;
  pratyantardashaLord: PlanetId;
  sookshmaLord: PlanetId;
  pranaLord: PlanetId;
  mahadasha: MahadashaPeriod;
  antardasha: AntardashaPeriod;
  pratyantardasha: PratyantardashaPeriod;
  sookshma: SookshmaDashaPeriod;
  prana: PranaDashaPeriod;
}

export function formatCivilDateTime(jdUT: number, utcOffsetHours = 0): string {
  const { year, month, day, hour, minute } = julianDayToDate(jdUT, utcOffsetHours);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const yStr = year <= 0 ? `${Math.abs(year - 1)} BCE` : String(year);
  return `${String(day).padStart(2, '0')} ${months[month - 1]} ${yStr} ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

/**
 * Formats fractional Dasha years into `Xy Ym Zd` using exact 360-day year integer arithmetic
 * so `m === 11, d === 30` cleanly rolls over to `${y + 1}y 0m 0d`.
 */
export function formatYearsToYMD(years: number): string {
  const safeYears = Math.max(0, years);
  let totalDays = Math.round(safeYears * 360);
  const y = Math.floor(totalDays / 360);
  totalDays -= y * 360;
  const m = Math.floor(totalDays / 30);
  const d = totalDays - m * 30;
  return `${y}y ${m}m ${d}d`;
}

export function formatShortDuration(years: number): string {
  const safeYears = Math.max(0, years);
  let totalDays = Math.round(safeYears * 360);
  const y = Math.floor(totalDays / 360);
  totalDays -= y * 360;
  const m = Math.floor(totalDays / 30);
  const d = totalDays - m * 30;
  if (y > 0) return `${y}y ${m}m ${d}d`;
  if (m > 0) return `${m}m ${d}d`;
  return `${d}d`;
}

/** Formats sub-day / multi-day Sookshma & Prana durations cleanly (e.g. `4d 12h`, `7h 40m`) */
export function formatDaysHoursDuration(days: number): string {
  const safeDays = Math.max(0, days);
  const totalMinutes = Math.round(safeDays * 1440);
  const d = Math.floor(totalMinutes / 1440);
  const remMin = totalMinutes - d * 1440;
  const h = Math.floor(remMin / 60);
  const m = remMin - h * 60;
  if (d >= 30) {
    const months = Math.floor(d / 30);
    const remDays = d % 30;
    return `${months}m ${remDays}d`;
  }
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

/**
 * Compute Moon's effective 0-360° sidereal longitude inside any Shodashvarga chart
 * (for Divisional Vimshottari Dasha). For D1, returns natal Moon longitude unchanged.
 */
export function getDivisionalMoonLongitude(
  natalMoonLon: number,
  vargaId: VargaId
): number {
  if (vargaId === 'D1') return normalize360(natalMoonLon);
  const v = computeVargaSign(natalMoonLon, vargaId);
  return normalize360(v.signIndex * 30 + v.vargaDegree);
}

/**
 * On-demand 4th-level Sookshma Dasha (SD) expansion for any Pratyantardasha.
 */
export function computeSookshmaDashas(
  pd: PratyantardashaPeriod,
  birthJDUT: number,
  utcOffsetHours: number,
  yearLengthDays: number
): SookshmaDashaPeriod[] {
  const startIdx = VIMSHOTTARI_ORDER.findIndex((o) => o.lord === pd.lord);
  const result: SookshmaDashaPeriod[] = [];
  let cursor = pd.startJD;

  for (let s = 0; s < 9; s++) {
    const sdSpec = VIMSHOTTARI_ORDER[(startIdx + s) % 9];
    const sdYears = (pd.durationYears * sdSpec.years) / 120;
    const sdDays = sdYears * yearLengthDays;
    const sdStart = cursor;
    const sdEnd = cursor + sdDays;

    const elapsedBeforeBirth = pd.isBirthMahadasha && sdEnd <= birthJDUT;
    const spansBirth = pd.isBirthMahadasha && sdStart < birthJDUT && sdEnd > birthJDUT;
    const displayStartJD = spansBirth ? birthJDUT : sdStart;

    result.push({
      mahadashaLord: pd.mahadashaLord,
      antardashaLord: pd.antardashaLord,
      pratyantardashaLord: pd.lord,
      lord: sdSpec.lord,
      abbr: PLANET_META[sdSpec.lord].abbr,
      sanskritName: PLANET_META[sdSpec.lord].sanskrit,
      startJD: sdStart,
      endJD: sdEnd,
      displayStartJD,
      startDate: formatCivilDate(displayStartJD, utcOffsetHours),
      endDate: formatCivilDate(sdEnd, utcOffsetHours),
      startDateTime: formatCivilDateTime(displayStartJD, utcOffsetHours),
      endDateTime: formatCivilDateTime(sdEnd, utcOffsetHours),
      durationYears: sdYears,
      durationDays: sdDays,
      elapsedBeforeBirth,
      spansBirth,
    });

    cursor = sdEnd;
  }

  return result;
}

/**
 * On-demand 5th-level Prana Dasha (PrD) expansion for any Sookshma Dasha.
 */
export function computePranaDashas(
  sd: SookshmaDashaPeriod,
  birthJDUT: number,
  utcOffsetHours: number,
  yearLengthDays: number,
  isBirthMahadasha: boolean
): PranaDashaPeriod[] {
  const startIdx = VIMSHOTTARI_ORDER.findIndex((o) => o.lord === sd.lord);
  const result: PranaDashaPeriod[] = [];
  let cursor = sd.startJD;

  for (let p = 0; p < 9; p++) {
    const prSpec = VIMSHOTTARI_ORDER[(startIdx + p) % 9];
    const prYears = (sd.durationYears * prSpec.years) / 120;
    const prDays = prYears * yearLengthDays;
    const prStart = cursor;
    const prEnd = cursor + prDays;

    const elapsedBeforeBirth = isBirthMahadasha && prEnd <= birthJDUT;
    const spansBirth = isBirthMahadasha && prStart < birthJDUT && prEnd > birthJDUT;
    const displayStartJD = spansBirth ? birthJDUT : prStart;

    result.push({
      mahadashaLord: sd.mahadashaLord,
      antardashaLord: sd.antardashaLord,
      pratyantardashaLord: sd.pratyantardashaLord,
      sookshmaLord: sd.lord,
      lord: prSpec.lord,
      abbr: PLANET_META[prSpec.lord].abbr,
      sanskritName: PLANET_META[prSpec.lord].sanskrit,
      startJD: prStart,
      endJD: prEnd,
      displayStartJD,
      startDateTime: formatCivilDateTime(displayStartJD, utcOffsetHours),
      endDateTime: formatCivilDateTime(prEnd, utcOffsetHours),
      durationYears: prYears,
      durationDays: prDays,
      elapsedBeforeBirth,
      spansBirth,
    });

    cursor = prEnd;
  }

  return result;
}

export function computeVimshottariDasha(
  natalMoonSiderealLon: number,
  birthJDUT: number,
  utcOffsetHours: number,
  yearType: DashaYearType,
  vargaId: VargaId = 'D1'
): VimshottariResult {
  const yearLengthDays = DASHA_YEAR_OPTIONS[yearType].days;
  const effectiveMoonLon = getDivisionalMoonLongitude(natalMoonSiderealLon, vargaId);
  const nakSpan = 360 / 27;
  const nakIndex = Math.floor(effectiveMoonLon / nakSpan) % 27;
  const offsetInNak = effectiveMoonLon - nakIndex * nakSpan;
  const elapsedFraction = offsetInNak / nakSpan;
  const remainingFraction = 1 - elapsedFraction;
  const pada = Math.min(4, Math.floor(offsetInNak / (nakSpan / 4)) + 1);

  const nakMeta = NAKSHATRA_LIST[nakIndex];
  const startOrderIdx = VIMSHOTTARI_ORDER.findIndex((item) => item.lord === nakMeta.lord);
  const birthDashaFullYears = VIMSHOTTARI_ORDER[startOrderIdx].years;
  const balanceYears = birthDashaFullYears * remainingFraction;

  const firstTheoreticalStartJD =
    birthJDUT - birthDashaFullYears * elapsedFraction * yearLengthDays;

  const mahadashas: MahadashaPeriod[] = [];
  let cursorTheoreticalJD = firstTheoreticalStartJD;

  const count = elapsedFraction > 0.001 ? 10 : 9;

  for (let i = 0; i < count; i++) {
    const orderIdx = (startOrderIdx + i) % 9;
    const { lord, years } = VIMSHOTTARI_ORDER[orderIdx];
    const mStartTheoretical = cursorTheoreticalJD;
    const mEndJD = mStartTheoretical + years * yearLengthDays;
    const mStartEffective = i === 0 ? birthJDUT : mStartTheoretical;

    const antardashas: AntardashaPeriod[] = [];
    let adCursor = mStartTheoretical;

    for (let j = 0; j < 9; j++) {
      const adIdx = (orderIdx + j) % 9;
      const adSpec = VIMSHOTTARI_ORDER[adIdx];
      const adYears = (years * adSpec.years) / 120;
      const adDays = adYears * yearLengthDays;
      const adStart = adCursor;
      const adEnd = adCursor + adDays;

      const elapsedBeforeBirth = i === 0 && adEnd <= birthJDUT;
      const spansBirth = i === 0 && adStart < birthJDUT && adEnd > birthJDUT;
      const displayStartJD = spansBirth ? birthJDUT : adStart;

      const pratyantardashas: PratyantardashaPeriod[] = [];
      let pdCursor = adStart;

      for (let k = 0; k < 9; k++) {
        const pdIdx = (adIdx + k) % 9;
        const pdSpec = VIMSHOTTARI_ORDER[pdIdx];
        const pdYears = (adYears * pdSpec.years) / 120;
        const pdDays = pdYears * yearLengthDays;
        const pdStart = pdCursor;
        const pdEnd = pdCursor + pdDays;

        const pdElapsedBeforeBirth = i === 0 && pdEnd <= birthJDUT;
        const pdSpansBirth = i === 0 && pdStart < birthJDUT && pdEnd > birthJDUT;
        const pdDisplayStartJD = pdSpansBirth ? birthJDUT : pdStart;

        pratyantardashas.push({
          mahadashaLord: lord,
          antardashaLord: adSpec.lord,
          lord: pdSpec.lord,
          abbr: PLANET_META[pdSpec.lord].abbr,
          sanskritName: PLANET_META[pdSpec.lord].sanskrit,
          startJD: pdStart,
          endJD: pdEnd,
          displayStartJD: pdDisplayStartJD,
          startDate: formatCivilDate(pdDisplayStartJD, utcOffsetHours),
          endDate: formatCivilDate(pdEnd, utcOffsetHours),
          durationYears: pdYears,
          durationDays: pdDays,
          elapsedBeforeBirth: pdElapsedBeforeBirth,
          spansBirth: pdSpansBirth,
          isBirthMahadasha: i === 0,
        });

        pdCursor = pdEnd;
      }

      antardashas.push({
        mahadashaLord: lord,
        lord: adSpec.lord,
        abbr: PLANET_META[adSpec.lord].abbr,
        sanskritName: PLANET_META[adSpec.lord].sanskrit,
        startJD: adStart,
        endJD: adEnd,
        displayStartJD,
        startDate: formatCivilDate(displayStartJD, utcOffsetHours),
        endDate: formatCivilDate(adEnd, utcOffsetHours),
        durationYears: adYears,
        durationDays: adDays,
        elapsedBeforeBirth,
        spansBirth,
        pratyantardashas,
      });

      adCursor = adEnd;
    }

    mahadashas.push({
      index: i,
      lord,
      abbr: PLANET_META[lord].abbr,
      sanskritName: PLANET_META[lord].sanskrit,
      fullYears: years,
      effectiveYears: i === 0 ? balanceYears : years,
      theoreticalStartJD: mStartTheoretical,
      startJD: mStartEffective,
      endJD: mEndJD,
      startDate: formatCivilDate(mStartEffective, utcOffsetHours),
      endDate: formatCivilDate(mEndJD, utcOffsetHours),
      isBirthDasha: i === 0,
      antardashas,
    });

    cursorTheoreticalJD = mEndJD;
  }

  return {
    vargaId,
    effectiveMoonLongitude: effectiveMoonLon,
    yearType,
    yearLengthDays,
    birthJDUT,
    utcOffsetHours,
    birthNakshatra: nakMeta.name,
    birthPada: pada,
    birthLord: nakMeta.lord,
    elapsedFraction,
    remainingFraction,
    balanceYears,
    balanceLabel: formatYearsToYMD(balanceYears),
    mahadashas,
  };
}

/**
 * Locate the exact active 5-level Mahadasha -> Antardasha -> Pratyantardasha -> Sookshma -> Prana
 * for any target Julian Day UT.
 */
export function findActiveDashaAtJD(
  dasha: VimshottariResult,
  targetJDUT: number
): ActiveDashaPointer | null {
  for (const md of dasha.mahadashas) {
    if (targetJDUT >= md.startJD && targetJDUT < md.endJD) {
      for (const ad of md.antardashas) {
        if (!ad.elapsedBeforeBirth && targetJDUT >= ad.displayStartJD && targetJDUT < ad.endJD) {
          for (const pd of ad.pratyantardashas) {
            if (!pd.elapsedBeforeBirth && targetJDUT >= pd.displayStartJD && targetJDUT < pd.endJD) {
              const sookshmas = computeSookshmaDashas(
                pd,
                dasha.birthJDUT,
                dasha.utcOffsetHours,
                dasha.yearLengthDays
              );
              const sd =
                sookshmas.find(
                  (s) =>
                    !s.elapsedBeforeBirth &&
                    targetJDUT >= s.displayStartJD &&
                    targetJDUT < s.endJD
                ) ?? sookshmas[0];

              const pranas = computePranaDashas(
                sd,
                dasha.birthJDUT,
                dasha.utcOffsetHours,
                dasha.yearLengthDays,
                md.isBirthDasha
              );
              const pr =
                pranas.find(
                  (p) =>
                    !p.elapsedBeforeBirth &&
                    targetJDUT >= p.displayStartJD &&
                    targetJDUT < p.endJD
                ) ?? pranas[0];

              return {
                mahadashaIndex: md.index,
                antardashaLord: ad.lord,
                pratyantardashaLord: pd.lord,
                sookshmaLord: sd.lord,
                pranaLord: pr.lord,
                mahadasha: md,
                antardasha: ad,
                pratyantardasha: pd,
                sookshma: sd,
                prana: pr,
              };
            }
          }
        }
      }
    }
  }
  return null;
}
