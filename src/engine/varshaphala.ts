/**
 * Tajika Varshaphala (Solar Return) & Masapravesha (Monthly 30° Solar Return) Engine
 * - Exact sub-second iterative root-finder (Newton-Raphson + bisection guard) on the active Surya Siddhanta engine
 * - Full return chart cast at birth or current residence city
 * - Muntha & Muntha Lord (annual + monthly progression)
 * - Panchadhikari (5 Office-Bearers) & Varshesha (Year Lord)
 * - Mudda Dasha (360-day Vimshottari compressed into 1 solar year, down to Antardasha)
 *
 * 100% deterministic client-side TypeScript (Zero external/AI APIs).
 */

import {
  VIMSHOTTARI_ORDER,
  formatCivilDateTime,
  formatDaysHoursDuration,
} from './dasha';
import {
  BhaveshaSummary,
  ClassicalPlanetId,
  RASHI_LORDS,
  UchchadiInfo,
  computeBhavaMadhyaBhavesha,
  computeUchchadiMap,
} from './kundaleeAnalysis';
import {
  BirthInput,
  ChartCalculationResult,
  NAKSHATRA_LIST,
  PLANET_META,
  PlanetId,
  RASHI_NAMES,
  SIDEREAL_SOLAR_YEAR_DAYS,
  SuryaSiddhantaConfig,
  calculateBirthChart,
  computeTrueSunLongitudeAtJD,
  formatCivilDate,
  julianDayToDate,
  normalize360,
  shortestAngleDiff,
} from './suryaSiddhanta';

export type ReturnMode = 'varsha' | 'masa';

export interface ReturnLocationOverride {
  locationName: string;
  latitude: number;
  longitude: number;
  utcOffset: number;
}

export interface PanchadhikariCandidate {
  role: string;
  sanskritRole: string;
  lord: ClassicalPlanetId;
  signName: string;
  houseInReturn: number;
  aspectsVarshaLagna: boolean;
  aspectNote: string;
  uchchadiCode: number;
  baseDignity: number;
  isCombust: boolean;
  effectiveDignity: number;
  strengthScore: number;
}

export interface MuddaAntardasha {
  mahadashaLord: PlanetId;
  lord: PlanetId;
  abbr: string;
  sanskritName: string;
  startJD: number;
  endJD: number;
  startDate: string;
  endDate: string;
  startDateTime: string;
  endDateTime: string;
  durationDays: number;
}

export interface MuddaMahadasha {
  index: number;
  lord: PlanetId;
  abbr: string;
  sanskritName: string;
  nominalDays360: number;
  effectiveDays: number;
  startJD: number;
  endJD: number;
  startDate: string;
  endDate: string;
  isOpeningBalance: boolean;
  antardashas: MuddaAntardasha[];
}

export interface MuddaDashaResult {
  startNakshatra: string;
  startPada: number;
  startLord: PlanetId;
  spanDays: number;
  mahadashas: MuddaMahadasha[];
}

export interface VarshaphalaResult {
  mode: ReturnMode;
  completedYears: number; // 0 = birth year (running year 1), N = Nth solar return (running year N+1)
  runningYearNumber: number; // completedYears + 1
  masaIndex: number; // 0..11 (0 = Varshapravesha / Month 1, 1 = +30°, ..., 11 = +330°)
  targetSunLongitude: number;
  returnJDUT: number;
  nextReturnJDUT: number;
  convergenceErrorArcsec: number;
  returnLocalDate: string; // YYYY-MM-DD
  returnLocalTime: string; // HH:MM:SS
  returnFormattedDateTime: string;
  isDayReturn: boolean;
  returnChart: ChartCalculationResult;
  returnUchchadi: Record<PlanetId, UchchadiInfo>;
  returnBhavesha: BhaveshaSummary;
  muntha: {
    signIndex: number;
    signName: string;
    signSanskrit: string;
    lord: ClassicalPlanetId;
    houseInReturn: number;
    masaSignIndex: number;
    masaSignName: string;
    masaLord: ClassicalPlanetId;
    masaHouseInReturn: number;
  };
  panchadhikari: PanchadhikariCandidate[];
  varshesha: {
    lord: ClassicalPlanetId;
    reason: string;
    selectedFromRole: string;
  };
  muddaDasha: MuddaDashaResult;
}

/**
 * Classical Tajika Tri-Rashi Pati table indexed by Varsha Lagna sign (0 = Aries .. 11 = Pisces).
 */
const TRI_RASHI_PATI_DAY: ReadonlyArray<ClassicalPlanetId> = [
  'Sun', // Aries
  'Venus', // Taurus
  'Saturn', // Gemini
  'Venus', // Cancer
  'Jupiter', // Leo
  'Moon', // Virgo
  'Mercury', // Libra
  'Mars', // Scorpio
  'Saturn', // Sagittarius
  'Mars', // Capricorn
  'Jupiter', // Aquarius
  'Moon', // Pisces
];

const TRI_RASHI_PATI_NIGHT: ReadonlyArray<ClassicalPlanetId> = [
  'Jupiter', // Aries
  'Moon', // Taurus
  'Mercury', // Gemini
  'Mars', // Cancer
  'Sun', // Leo
  'Venus', // Virgo
  'Saturn', // Libra
  'Venus', // Scorpio
  'Jupiter', // Sagittarius
  'Moon', // Capricorn
  'Mercury', // Aquarius
  'Mars', // Pisces
];

/**
 * Exact iterative root-finder (Newton-Raphson with safe bisection fallback)
 * finding Julian Day UT where Surya Siddhanta True Sidereal Sun equals `targetLon`
 * to < 0.05 seconds precision (residual < 1e-7 deg).
 */
export function findSolarReturnJD(
  natalSunLon: number,
  natalJDUT: number,
  completedYears: number,
  monthStep: number,
  config: SuryaSiddhantaConfig
): { jdUT: number; targetLon: number; residualDeg: number } {
  const targetLon = normalize360(natalSunLon + monthStep * 30);
  const approxYears = completedYears + monthStep / 12;
  let jd = natalJDUT + approxYears * SIDEREAL_SOLAR_YEAR_DAYS;

  // Phase 1: Newton-Raphson (converges in 3-5 iterations to < 1e-9 deg)
  let residual = 999;
  for (let i = 0; i < 20; i++) {
    const sunLon = computeTrueSunLongitudeAtJD(jd, config);
    residual = shortestAngleDiff(targetLon, sunLon);
    if (Math.abs(residual) < 1e-8) {
      break;
    }
    const dt = 0.01;
    const lonPlus = computeTrueSunLongitudeAtJD(jd + dt, config);
    const lonMinus = computeTrueSunLongitudeAtJD(jd - dt, config);
    const speedDegPerDay = shortestAngleDiff(lonPlus, lonMinus) / (2 * dt);
    const safeSpeed = Math.abs(speedDegPerDay) > 0.2 ? speedDegPerDay : 0.9856;
    const stepDays = Math.max(-25, Math.min(25, residual / safeSpeed));
    jd += stepDays;
  }

  // Phase 2: Bisection verification guard if Newton residual wasn't tight enough
  if (Math.abs(residual) > 1e-6) {
    let low = jd - 2.0;
    let high = jd + 2.0;
    for (let i = 0; i < 45; i++) {
      const mid = 0.5 * (low + high);
      const midDiff = shortestAngleDiff(
        targetLon,
        computeTrueSunLongitudeAtJD(mid, config)
      );
      if (Math.abs(midDiff) < 1e-8) {
        jd = mid;
        residual = midDiff;
        break;
      }
      if (midDiff > 0) {
        low = mid;
      } else {
        high = mid;
      }
      jd = mid;
      residual = midDiff;
    }
  }

  return { jdUT: jd, targetLon, residualDeg: Math.abs(residual) };
}

function jdToLocalIsoParts(
  jdUT: number,
  utcOffsetHours: number
): { date: string; time: string } {
  const { year, month, day, hour, minute, second } = julianDayToDate(
    jdUT,
    utcOffsetHours
  );
  const yStr = String(Math.max(1, year)).padStart(4, '0');
  const mStr = String(month).padStart(2, '0');
  const dStr = String(day).padStart(2, '0');
  const hStr = String(hour).padStart(2, '0');
  const minStr = String(minute).padStart(2, '0');
  const sStr = String(Math.min(59, Math.max(0, Math.round(second)))).padStart(2, '0');
  return {
    date: `${yStr}-${mStr}-${dStr}`,
    time: `${hStr}:${minStr}:${sStr}`,
  };
}

/**
 * Tajika sign aspect to Varsha Lagna:
 * Planet in 1st (conjunct), 3rd, 5th, 7th, 9th, or 11th sign from Varsha Lagna has Tajika aspect.
 */
function checkTajikaAspectToLagna(
  planetSignIndex: number,
  lagnaSignIndex: number
): { hasAspect: boolean; note: string } {
  const relHouse = ((planetSignIndex - lagnaSignIndex + 12) % 12) + 1;
  if (relHouse === 1) return { hasAspect: true, note: 'Conjunct Varsha Lagna (H1)' };
  if (relHouse === 7) return { hasAspect: true, note: 'Full Opposition (H7)' };
  if (relHouse === 5 || relHouse === 9) return { hasAspect: true, note: `Friendly Trine (H${relHouse})` };
  if (relHouse === 3 || relHouse === 11) return { hasAspect: true, note: `Friendly Sextile (H${relHouse})` };
  if (relHouse === 4 || relHouse === 10) return { hasAspect: true, note: `Inimical Square (H${relHouse})` };
  return { hasAspect: false, note: `No Tajika aspect (H${relHouse})` };
}

/**
 * Compute Mudda Dasha (360-day Vimshottari compressed into 1 solar year or 1 Masa),
 * starting from the Return Chart's Moon Nakshatra & balance, down to Antardasha.
 */
function computeMuddaDasha(
  returnMoonLon: number,
  startJDUT: number,
  endJDUT: number,
  utcOffsetHours: number
): MuddaDashaResult {
  const spanDays = Math.max(1, endJDUT - startJDUT);
  const nakSpan = 360 / 27;
  const normLon = normalize360(returnMoonLon);
  const nakIndex = Math.floor(normLon / nakSpan) % 27;
  const offsetInNak = normLon - nakIndex * nakSpan;
  const elapsedFraction = offsetInNak / nakSpan;
  const remainingFraction = 1 - elapsedFraction;
  const pada = Math.min(4, Math.floor(offsetInNak / (nakSpan / 4)) + 1);
  const nakMeta = NAKSHATRA_LIST[nakIndex];

  const startOrderIdx = VIMSHOTTARI_ORDER.findIndex((o) => o.lord === nakMeta.lord);
  const openingSpec = VIMSHOTTARI_ORDER[startOrderIdx];
  const openingFullDays = (openingSpec.years / 120) * spanDays;
  const firstTheoreticalStartJD = startJDUT - openingFullDays * elapsedFraction;

  const count = elapsedFraction > 0.001 ? 10 : 9;
  const mahadashas: MuddaMahadasha[] = [];
  let cursorTheoreticalJD = firstTheoreticalStartJD;

  for (let i = 0; i < count; i++) {
    const orderIdx = (startOrderIdx + i) % 9;
    const { lord, years } = VIMSHOTTARI_ORDER[orderIdx];
    const fullDays = (years / 120) * spanDays;
    const mStartTheoretical = cursorTheoreticalJD;
    const mEndTheoretical = mStartTheoretical + fullDays;

    // Clamp to [startJDUT, endJDUT] so the compressed cycle fits the exact return year
    const clampedStart = Math.max(startJDUT, mStartTheoretical);
    const clampedEnd = Math.min(endJDUT, mEndTheoretical);
    if (clampedEnd <= clampedStart + 1e-6) {
      cursorTheoreticalJD = mEndTheoretical;
      continue;
    }

    const antardashas: MuddaAntardasha[] = [];
    let adCursor = mStartTheoretical;
    for (let j = 0; j < 9; j++) {
      const adIdx = (orderIdx + j) % 9;
      const adSpec = VIMSHOTTARI_ORDER[adIdx];
      const adFullDays = (fullDays * adSpec.years) / 120;
      const adStart = adCursor;
      const adEnd = adCursor + adFullDays;

      const adClampedStart = Math.max(startJDUT, adStart);
      const adClampedEnd = Math.min(endJDUT, adEnd);
      if (adClampedEnd > adClampedStart + 1e-6) {
        antardashas.push({
          mahadashaLord: lord,
          lord: adSpec.lord,
          abbr: PLANET_META[adSpec.lord].abbr,
          sanskritName: PLANET_META[adSpec.lord].sanskrit,
          startJD: adClampedStart,
          endJD: adClampedEnd,
          startDate: formatCivilDate(adClampedStart, utcOffsetHours),
          endDate: formatCivilDate(adClampedEnd, utcOffsetHours),
          startDateTime: formatCivilDateTime(adClampedStart, utcOffsetHours),
          endDateTime: formatCivilDateTime(adClampedEnd, utcOffsetHours),
          durationDays: adClampedEnd - adClampedStart,
        });
      }
      adCursor = adEnd;
    }

    mahadashas.push({
      index: mahadashas.length,
      lord,
      abbr: PLANET_META[lord].abbr,
      sanskritName: PLANET_META[lord].sanskrit,
      nominalDays360: years * 3, // In 360-day Mudda, each Vimshottari year = 3 days
      effectiveDays: clampedEnd - clampedStart,
      startJD: clampedStart,
      endJD: clampedEnd,
      startDate: formatCivilDate(clampedStart, utcOffsetHours),
      endDate: formatCivilDate(clampedEnd, utcOffsetHours),
      isOpeningBalance: i === 0 && remainingFraction < 0.999,
      antardashas,
    });

    cursorTheoreticalJD = mEndTheoretical;
  }

  return {
    startNakshatra: nakMeta.name,
    startPada: pada,
    startLord: nakMeta.lord,
    spanDays,
    mahadashas,
  };
}

/**
 * Full Varshapravesha (Annual Solar Return) or Masapravesha (Monthly 30° Solar Return) calculation.
 */
export function computeVarshaphala(
  natalChart: ChartCalculationResult,
  completedYears: number,
  mode: ReturnMode,
  masaIndex: number,
  config: SuryaSiddhantaConfig,
  locationOverride?: ReturnLocationOverride | null
): VarshaphalaResult {
  const safeCompletedYears = Math.max(0, Math.floor(completedYears));
  const safeMasaIndex = mode === 'masa' ? Math.max(0, Math.min(11, Math.floor(masaIndex))) : 0;

  const natalSunLon = natalChart.planets[0].longitude;
  const natalJDUT = natalChart.julianDayUT;

  // Solve exact current return moment & next return moment
  const currentReturn = findSolarReturnJD(
    natalSunLon,
    natalJDUT,
    safeCompletedYears,
    safeMasaIndex,
    config
  );
  const nextReturn =
    mode === 'masa'
      ? findSolarReturnJD(
          natalSunLon,
          natalJDUT,
          safeMasaIndex === 11 ? safeCompletedYears + 1 : safeCompletedYears,
          (safeMasaIndex + 1) % 12,
          config
        )
      : findSolarReturnJD(
          natalSunLon,
          natalJDUT,
          safeCompletedYears + 1,
          0,
          config
        );

  const loc: ReturnLocationOverride = locationOverride ?? {
    locationName: natalChart.input.locationName,
    latitude: natalChart.input.latitude,
    longitude: natalChart.input.longitude,
    utcOffset: natalChart.input.utcOffset,
  };

  const { date, time } = jdToLocalIsoParts(currentReturn.jdUT, loc.utcOffset);

  const returnInput: BirthInput = {
    name:
      mode === 'varsha'
        ? `${natalChart.input.name} · Year ${safeCompletedYears + 1} Varshaphala`
        : `${natalChart.input.name} · Y${safeCompletedYears + 1} Masa ${safeMasaIndex + 1}`,
    date,
    time,
    utcOffset: loc.utcOffset,
    latitude: loc.latitude,
    longitude: loc.longitude,
    locationName: loc.locationName,
  };

  const returnChart = calculateBirthChart(returnInput, config);
  const returnUchchadi = computeUchchadiMap(returnChart.planets);
  const returnBhavesha = computeBhavaMadhyaBhavesha(returnChart);

  const isDayReturn =
    currentReturn.jdUT >= returnChart.solarEvents.sunriseJDUT &&
    currentReturn.jdUT < returnChart.solarEvents.sunsetJDUT;

  // Muntha progression: advances 1 sign per completed year from Natal Lagna
  const natalLagnaSign = natalChart.ascendant.signIndex;
  const returnLagnaSign = returnChart.ascendant.signIndex;
  const munthaSignIndex = (natalLagnaSign + safeCompletedYears) % 12;
  const munthaLord = RASHI_LORDS[munthaSignIndex];
  const munthaHouseInReturn = ((munthaSignIndex - returnLagnaSign + 12) % 12) + 1;

  const masaSignIndex = (munthaSignIndex + safeMasaIndex) % 12;
  const masaLord = RASHI_LORDS[masaSignIndex];
  const masaHouseInReturn = ((masaSignIndex - returnLagnaSign + 12) % 12) + 1;

  // Panchadhikari (5 Classical Tajika Office-Bearers)
  const janmaLagnesha = RASHI_LORDS[natalLagnaSign];
  const varshaLagnesha = RASHI_LORDS[returnLagnaSign];
  const triRashiPati = isDayReturn
    ? TRI_RASHI_PATI_DAY[returnLagnaSign]
    : TRI_RASHI_PATI_NIGHT[returnLagnaSign];
  const returnSun = returnChart.planets[0];
  const returnMoon = returnChart.planets[1];
  const dinaRatriPati = isDayReturn
    ? RASHI_LORDS[returnSun.signIndex]
    : RASHI_LORDS[returnMoon.signIndex];

  const roleSpecs: Array<{ role: string; sanskritRole: string; lord: ClassicalPlanetId }> = [
    { role: 'Muntha Lord', sanskritRole: 'Munthesha', lord: munthaLord },
    { role: 'Birth Lagna Lord', sanskritRole: 'Janma Lagnesha', lord: janmaLagnesha },
    { role: 'Return Lagna Lord', sanskritRole: 'Varsha Lagnesha', lord: varshaLagnesha },
    {
      role: isDayReturn ? 'Tri-Rashi Pati (Day)' : 'Tri-Rashi Pati (Night)',
      sanskritRole: 'Tri-Rashi Pati',
      lord: triRashiPati,
    },
    {
      role: isDayReturn ? 'Dina Pati (Sun Sign Lord)' : 'Ratri Pati (Moon Sign Lord)',
      sanskritRole: isDayReturn ? 'Dina Pati' : 'Ratri Pati',
      lord: dinaRatriPati,
    },
  ];

  const panchadhikari: PanchadhikariCandidate[] = roleSpecs.map((spec) => {
    const pos = returnChart.planets.find((p) => p.id === spec.lord)!;
    const uch = returnUchchadi[spec.lord];
    const aspect = checkTajikaAspectToLagna(pos.signIndex, returnLagnaSign);
    const houseInReturn = ((pos.signIndex - returnLagnaSign + 12) % 12) + 1;

    // Extract base dignity (1..9) from Uchchadi code so Asta (+10) never inflates rank.
    // Penalize combust candidates by halving their effective dignity.
    const code = uch.code;
    const baseDignity = code > 10 ? code - 10 : code;
    const isCombust = code > 10;
    const effectiveDignity = isCombust ? baseDignity * 0.5 : baseDignity;

    let houseBonus = 0;
    if (houseInReturn === 1 || houseInReturn === 4 || houseInReturn === 7 || houseInReturn === 10) {
      houseBonus = 1.5;
    } else if (houseInReturn === 5 || houseInReturn === 9) {
      houseBonus = 1.0;
    } else if (houseInReturn === 6 || houseInReturn === 8 || houseInReturn === 12) {
      houseBonus = -1.0;
    }

    const strengthScore = effectiveDignity * 2 + houseBonus + (aspect.hasAspect ? 2 : 0);

    return {
      role: spec.role,
      sanskritRole: spec.sanskritRole,
      lord: spec.lord,
      signName: pos.signName,
      houseInReturn,
      aspectsVarshaLagna: aspect.hasAspect,
      aspectNote: aspect.note,
      uchchadiCode: code,
      baseDignity,
      isCombust,
      effectiveDignity,
      strengthScore,
    };
  });

  // Varshesha Selection: Prefer non-combust Panchadhikari candidates with Tajika aspect to
  // Varsha Lagna first, ranked by effectiveDignity (then house/aspect strengthScore).
  // Fallback to combust aspecting candidates, then Munthesha if none aspect Varsha Lagna.
  const aspecting = panchadhikari.filter((c) => c.aspectsVarshaLagna);
  const nonCombustAspecting = aspecting.filter((c) => !c.isCombust);
  const pool =
    nonCombustAspecting.length > 0
      ? nonCombustAspecting
      : aspecting.length > 0
        ? aspecting
        : [panchadhikari[0]];

  const chosen = [...pool].sort((a, b) => {
    if (Math.abs(b.effectiveDignity - a.effectiveDignity) > 1e-6) {
      return b.effectiveDignity - a.effectiveDignity;
    }
    return b.strengthScore - a.strengthScore;
  })[0];

  const varsheshaReason =
    nonCombustAspecting.length > 0
      ? `Strongest non-combust Panchadhikari candidate (${chosen.sanskritRole}) with Tajika aspect to Varsha Lagna (${chosen.aspectNote}, Uchchadi ${chosen.uchchadiCode}).`
      : aspecting.length > 0
        ? `Strongest aspecting Panchadhikari candidate (${chosen.sanskritRole}; all aspecting candidates are Asta/combust, Uchchadi ${chosen.uchchadiCode}).`
        : `No Panchadhikari planet holds a direct Tajika aspect to Varsha Lagna; defaults to Munthesha (${chosen.lord}).`;

  const muddaDasha = computeMuddaDasha(
    returnMoon.longitude,
    currentReturn.jdUT,
    nextReturn.jdUT,
    loc.utcOffset
  );

  return {
    mode,
    completedYears: safeCompletedYears,
    runningYearNumber: safeCompletedYears + 1,
    masaIndex: safeMasaIndex,
    targetSunLongitude: currentReturn.targetLon,
    returnJDUT: currentReturn.jdUT,
    nextReturnJDUT: nextReturn.jdUT,
    convergenceErrorArcsec: currentReturn.residualDeg * 3600,
    returnLocalDate: date,
    returnLocalTime: time,
    returnFormattedDateTime: formatCivilDateTime(currentReturn.jdUT, loc.utcOffset),
    isDayReturn,
    returnChart,
    returnUchchadi,
    returnBhavesha,
    muntha: {
      signIndex: munthaSignIndex,
      signName: RASHI_NAMES[munthaSignIndex].en,
      signSanskrit: RASHI_NAMES[munthaSignIndex].sa,
      lord: munthaLord,
      houseInReturn: munthaHouseInReturn,
      masaSignIndex,
      masaSignName: RASHI_NAMES[masaSignIndex].en,
      masaLord,
      masaHouseInReturn,
    },
    panchadhikari,
    varshesha: {
      lord: chosen.lord,
      reason: varsheshaReason,
      selectedFromRole: chosen.sanskritRole,
    },
    muddaDasha,
  };
}

export interface MasaPreviewEntry {
  masaIndex: number; // 0..11
  label: string;
  sunOffsetDeg: number;
  dateTime: string;
  jdUT: number;
}

/**
 * Lightweight list of all 12 Masapravesha return timestamps for a selected completed year
 * so the user can jump directly to any of the 12 monthly returns.
 */
export function computeAllMasaTimestamps(
  natalChart: ChartCalculationResult,
  completedYears: number,
  config: SuryaSiddhantaConfig,
  utcOffsetHours: number
): MasaPreviewEntry[] {
  const natalSunLon = natalChart.planets[0].longitude;
  const natalJDUT = natalChart.julianDayUT;
  const entries: MasaPreviewEntry[] = [];

  for (let m = 0; m < 12; m++) {
    const solved = findSolarReturnJD(natalSunLon, natalJDUT, completedYears, m, config);
    entries.push({
      masaIndex: m,
      label: m === 0 ? 'Masa 1 (Varshapravesha)' : `Masa ${m + 1} (+${m * 30}°)`,
      sunOffsetDeg: m * 30,
      dateTime: formatCivilDateTime(solved.jdUT, utcOffsetHours),
      jdUT: solved.jdUT,
    });
  }
  return entries;
}

export { formatDaysHoursDuration };
