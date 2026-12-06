/**
 * Transit, 28-Nakshatra Sarvatobhadra Chakra (A22/A56) & 3-Ring Sudarshana Chakra (A21) Engine — Update v1.0
 *
 * Reuses the frozen Surya Siddhanta engine (calculateBirthChart) with ZERO edits to suryaSiddhanta.ts.
 * 100% deterministic client-side TypeScript. Zero AI/external API calls.
 */

import { AshtakavargaResult } from './ashtakavarga';
import {
  ClassicalPlanetId,
  UchchadiInfo,
  computeUchchadiMap,
} from './kundaleeAnalysis';
import {
  BirthInput,
  ChartCalculationResult,
  PLANET_META,
  PlanetId,
  PlanetPosition,
  RASHI_NAMES,
  SuryaSiddhantaConfig,
  calculateBirthChart,
  normalize360,
} from './suryaSiddhanta';
import { computeArudhaPadas } from './advancedKundalee';
import {
  computeDivisionalPosition,
  findAtmakarakaInfo,
  getVargaMeta,
} from './vargaEngine';

// ===========================================================================
// A. UCHCHADI GOCHAR & ASHTAKAVARGA TRANSIT ENGINE (A53)
// ===========================================================================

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

function computeSadeSatiStatus(
  transitChart: ChartCalculationResult,
  natalMoonSignIndex: number,
  natalMoonSignName: string
): SadeSatiStatus {
  const transitSaturn = transitChart.planets.find((p) => p.id === 'Saturn')!;
  const satHouse = ((transitSaturn.signIndex - natalMoonSignIndex + 12) % 12) + 1;

  if (satHouse === 12) {
    return {
      phase: 'sadesati_rising',
      isActive: true,
      saturnSignName: transitSaturn.signName,
      saturnHouseFromMoon: satHouse,
      natalMoonSignName,
      title: 'Shani Sade Sati Active — Rising Phase (1st Dhaiya)',
      description: `Transit Saturn in ${transitSaturn.signName} occupies the 12th house from Natal Moon (${natalMoonSignName}).`,
    };
  }
  if (satHouse === 1) {
    return {
      phase: 'sadesati_peak',
      isActive: true,
      saturnSignName: transitSaturn.signName,
      saturnHouseFromMoon: satHouse,
      natalMoonSignName,
      title: 'Shani Sade Sati Active — Peak Phase (2nd Dhaiya · Janma Shani)',
      description: `Transit Saturn in ${transitSaturn.signName} transits directly over Natal Moon (${natalMoonSignName}, 1st house).`,
    };
  }
  if (satHouse === 2) {
    return {
      phase: 'sadesati_setting',
      isActive: true,
      saturnSignName: transitSaturn.signName,
      saturnHouseFromMoon: satHouse,
      natalMoonSignName,
      title: 'Shani Sade Sati Active — Setting Phase (3rd Dhaiya)',
      description: `Transit Saturn in ${transitSaturn.signName} occupies the 2nd house from Natal Moon (${natalMoonSignName}).`,
    };
  }
  if (satHouse === 4) {
    return {
      phase: 'kantaka_dhaiya',
      isActive: true,
      saturnSignName: transitSaturn.signName,
      saturnHouseFromMoon: satHouse,
      natalMoonSignName,
      title: 'Kantaka Shani (4th House Dhaiya · Ardhashtama) Active',
      description: `Transit Saturn in ${transitSaturn.signName} occupies the 4th house from Natal Moon (${natalMoonSignName}).`,
    };
  }
  if (satHouse === 8) {
    return {
      phase: 'ashtama_dhaiya',
      isActive: true,
      saturnSignName: transitSaturn.signName,
      saturnHouseFromMoon: satHouse,
      natalMoonSignName,
      title: 'Ashtama Shani (8th House Dhaiya) Active',
      description: `Transit Saturn in ${transitSaturn.signName} occupies the 8th house from Natal Moon (${natalMoonSignName}).`,
    };
  }
  return {
    phase: 'none',
    isActive: false,
    saturnSignName: transitSaturn.signName,
    saturnHouseFromMoon: satHouse,
    natalMoonSignName,
    title: 'No Active Sade Sati or Dhaiya',
    description: `Transit Saturn in ${transitSaturn.signName} occupies house ${satHouse} from Natal Moon (${natalMoonSignName}).`,
  };
}

export type MoorthiType = 'Swarna' | 'Rajata' | 'Tamra' | 'Loha';

export interface MoorthiInfo {
  type: MoorthiType;
  metal: 'Gold' | 'Silver' | 'Copper' | 'Iron';
  quality: 'Best' | 'Good' | 'Moderate' | 'Challenging';
  moonHouseFromNatalMoon: number;
}

export type GocharVerdict =
  | 'Favorable'
  | 'Obstructed (Vedha)'
  | 'Mixed'
  | 'Challenging';

export interface UchchadiGocharRow {
  planet: PlanetPosition;
  uchchadi: UchchadiInfo;
  houseFromMoon: number; // 1..12
  houseFromLagna: number; // 1..12
  isNaturallyBeneficHouse: boolean;
  vedhaHouse: number | null;
  vedhaBlockers: PlanetId[];
  exemptPlanetsInVedhaHouse: PlanetId[];
  vedhaSummary: string;
  moorthi: MoorthiInfo;
  bavBindus: number | null; // 0..8 for classical 7, null for Rahu/Ketu
  savBindus: number;
  verdict: GocharVerdict;
}

export interface UchchadiGocharResult {
  transitChart: ChartCalculationResult;
  transitDate: string;
  transitTime: string;
  natalMoonSignIndex: number;
  natalMoonSignName: string;
  natalLagnaSignIndex: number;
  natalLagnaSignName: string;
  transitMoonHouseFromNatalMoon: number;
  transitMoonSavScore: number;
  rows: UchchadiGocharRow[];
  counts: {
    favorable: number;
    obstructed: number;
    mixed: number;
    challenging: number;
  };
  sadeSati: SadeSatiStatus;
}

function isClassicalPlanet(id: PlanetId): id is ClassicalPlanetId {
  return id !== 'Rahu' && id !== 'Ketu';
}

export function computeMoorthiFromMoonHouse(moonHouse: number): MoorthiInfo {
  if (moonHouse === 1 || moonHouse === 6 || moonHouse === 11) {
    return {
      type: 'Swarna',
      metal: 'Gold',
      quality: 'Best',
      moonHouseFromNatalMoon: moonHouse,
    };
  }
  if (moonHouse === 2 || moonHouse === 5 || moonHouse === 9) {
    return {
      type: 'Rajata',
      metal: 'Silver',
      quality: 'Good',
      moonHouseFromNatalMoon: moonHouse,
    };
  }
  if (moonHouse === 3 || moonHouse === 7 || moonHouse === 10) {
    return {
      type: 'Tamra',
      metal: 'Copper',
      quality: 'Moderate',
      moonHouseFromNatalMoon: moonHouse,
    };
  }
  return {
    type: 'Loha',
    metal: 'Iron',
    quality: 'Challenging',
    moonHouseFromNatalMoon: moonHouse,
  };
}

export function computeTransitChart(
  natalChart: ChartCalculationResult,
  transitDate: string,
  transitTime: string,
  config: SuryaSiddhantaConfig
): ChartCalculationResult {
  const transitInput: BirthInput = {
    name: `Transit ${transitDate}`,
    date: transitDate,
    time: transitTime,
    utcOffset: natalChart.input.utcOffset,
    latitude: natalChart.input.latitude,
    longitude: natalChart.input.longitude,
    locationName: natalChart.input.locationName,
  };
  return calculateBirthChart(transitInput, config);
}

export function computeUchchadiGochar(
  natalChart: ChartCalculationResult,
  ashtakavarga: AshtakavargaResult,
  transitDate: string,
  transitTime: string,
  config: SuryaSiddhantaConfig,
  precomputedTransitChart?: ChartCalculationResult
): UchchadiGocharResult {
  const transitChart =
    precomputedTransitChart ??
    computeTransitChart(natalChart, transitDate, transitTime, config);
  const transitUchchadi = computeUchchadiMap(transitChart.planets);

  const natalMoonSignIndex = natalChart.planets[1].signIndex;
  const natalMoonSignName = natalChart.planets[1].signName;
  const sadeSati = computeSadeSatiStatus(
    transitChart,
    natalMoonSignIndex,
    natalMoonSignName
  );
  const natalLagnaSignIndex = natalChart.ascendant.signIndex;
  const transitMoon = transitChart.planets[1];
  const transitMoonHouseFromNatalMoon =
    ((transitMoon.signIndex - natalMoonSignIndex + 12) % 12) + 1;
  const transitMoonSavScore = ashtakavarga.raw.sav[transitMoon.signIndex];
  const currentMoorthi = computeMoorthiFromMoonHouse(transitMoonHouseFromNatalMoon);

  // Map each house from Natal Moon to transiting occupants
  const planetsInMoonHouse: Record<number, PlanetId[]> = {};
  for (let h = 1; h <= 12; h++) planetsInMoonHouse[h] = [];
  for (const tp of transitChart.planets) {
    const hMoon = ((tp.signIndex - natalMoonSignIndex + 12) % 12) + 1;
    planetsInMoonHouse[hMoon].push(tp.id);
  }

  let favorable = 0;
  let obstructed = 0;
  let mixed = 0;
  let challenging = 0;

  const rows: UchchadiGocharRow[] = transitChart.planets.map((tp) => {
    const u = transitUchchadi[tp.id];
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
      for (const other of planetsInMoonHouse[vedhaHouse]) {
        if (other === tp.id) continue;
        if (isVedhaExemptPair(tp.id, other)) {
          exemptPlanetsInVedhaHouse.push(other);
        } else {
          vedhaBlockers.push(other);
        }
      }
    }

    const bavBindus = isClassicalPlanet(tp.id)
      ? ashtakavarga.raw.bav[tp.id][tp.signIndex]
      : null;
    const savBindus = ashtakavarga.raw.sav[tp.signIndex];

    let vedhaSummary: string;
    if (!isNaturallyBeneficHouse) {
      vedhaSummary = 'Not a benefic Gochar house';
    } else if (vedhaBlockers.length > 0) {
      vedhaSummary = `Obstructed from H${vedhaHouse} by ${vedhaBlockers
        .map((id) => PLANET_META[id].abbr)
        .join(', ')}`;
    } else if (exemptPlanetsInVedhaHouse.length > 0) {
      vedhaSummary = `Clear (H${vedhaHouse} ${exemptPlanetsInVedhaHouse
        .map((id) => PLANET_META[id].abbr)
        .join(', ')} exempt)`;
    } else {
      vedhaSummary = `Clear (H${vedhaHouse} unobstructed)`;
    }

    let verdict: GocharVerdict;
    if (isNaturallyBeneficHouse && vedhaBlockers.length > 0) {
      verdict = 'Obstructed (Vedha)';
      obstructed++;
    } else if (isNaturallyBeneficHouse) {
      const strongBindus =
        (bavBindus === null || bavBindus >= 4) && savBindus >= 25;
      if (strongBindus) {
        verdict = 'Favorable';
        favorable++;
      } else {
        verdict = 'Mixed';
        mixed++;
      }
    } else {
      const cushioned =
        (bavBindus !== null && bavBindus >= 5) ||
        savBindus >= 30 ||
        u.baseCode >= 7;
      if (cushioned) {
        verdict = 'Mixed';
        mixed++;
      } else {
        verdict = 'Challenging';
        challenging++;
      }
    }

    return {
      planet: tp,
      uchchadi: u,
      houseFromMoon,
      houseFromLagna,
      isNaturallyBeneficHouse,
      vedhaHouse,
      vedhaBlockers,
      exemptPlanetsInVedhaHouse,
      vedhaSummary,
      moorthi: currentMoorthi,
      bavBindus,
      savBindus,
      verdict,
    };
  });

  return {
    transitChart,
    transitDate,
    transitTime,
    natalMoonSignIndex,
    natalMoonSignName: RASHI_NAMES[natalMoonSignIndex].en,
    natalLagnaSignIndex,
    natalLagnaSignName: RASHI_NAMES[natalLagnaSignIndex].en,
    transitMoonHouseFromNatalMoon,
    transitMoonSavScore,
    rows,
    counts: {
      favorable,
      obstructed,
      mixed,
      challenging,
    },
    sadeSati,
  };
}

// ===========================================================================
// B. EXACT 28-NAKSHATRA SARVATOBHADRA CHAKRA (A22 & A56)
// ===========================================================================

export type SbcCellKind = 'nakshatra' | 'swara' | 'vyanjana' | 'rashi' | 'tithi';
export type SbcVargaOption = 'D1' | 'D9' | 'D10' | 'D60';
export type SbcSourceMode = 'transit' | 'natal';
export type SbcVedhaDirection = 'vama' | 'sammukha' | 'dakshina' | 'corner';

export interface Sbc28NakshatraDef {
  index: number; // 0..27 (Ashwini=0 .. Uttara Ashadha=20, Abhijit=21, Shravana=22 .. Revati=27)
  number: number; // 1..28
  name: string;
  abbr: string;
  startDeg: number;
  endDeg: number;
  row: number; // 0..8
  col: number; // 0..8
}

/**
 * Exact 28-Nakshatra longitude boundaries (Vinay Jha Proc_36_10) & 9x9 outer-ring coordinates.
 * Clockwise from Krittika at (0,1):
 * - Top (0,1..7): Krittika..Ashlesha
 * - Right (1..7,8): Magha..Vishakha
 * - Bottom (8,7..1): Anuradha..Uttara Ashadha, Abhijit, Shravana
 * - Left (7..1,0): Dhanishtha..Revati, Ashwini, Bharani
 */
export const SBC_28_NAKSHATRAS: ReadonlyArray<Sbc28NakshatraDef> = [
  { index: 0, number: 1, name: 'Ashwini', abbr: 'Asw', startDeg: 0, endDeg: 40 / 3, row: 2, col: 0 },
  { index: 1, number: 2, name: 'Bharani', abbr: 'Bha', startDeg: 40 / 3, endDeg: 80 / 3, row: 1, col: 0 },
  { index: 2, number: 3, name: 'Krittika', abbr: 'Kri', startDeg: 80 / 3, endDeg: 40, row: 0, col: 1 },
  { index: 3, number: 4, name: 'Rohini', abbr: 'Roh', startDeg: 40, endDeg: 160 / 3, row: 0, col: 2 },
  { index: 4, number: 5, name: 'Mrigashira', abbr: 'Mrg', startDeg: 160 / 3, endDeg: 200 / 3, row: 0, col: 3 },
  { index: 5, number: 6, name: 'Ardra', abbr: 'Ard', startDeg: 200 / 3, endDeg: 80, row: 0, col: 4 },
  { index: 6, number: 7, name: 'Punarvasu', abbr: 'Pun', startDeg: 80, endDeg: 280 / 3, row: 0, col: 5 },
  { index: 7, number: 8, name: 'Pushya', abbr: 'Pus', startDeg: 280 / 3, endDeg: 320 / 3, row: 0, col: 6 },
  { index: 8, number: 9, name: 'Ashlesha', abbr: 'Asl', startDeg: 320 / 3, endDeg: 120, row: 0, col: 7 },
  { index: 9, number: 10, name: 'Magha', abbr: 'Mag', startDeg: 120, endDeg: 400 / 3, row: 1, col: 8 },
  { index: 10, number: 11, name: 'Purva Phalguni', abbr: 'PPh', startDeg: 400 / 3, endDeg: 440 / 3, row: 2, col: 8 },
  { index: 11, number: 12, name: 'Uttara Phalguni', abbr: 'UPh', startDeg: 440 / 3, endDeg: 160, row: 3, col: 8 },
  { index: 12, number: 13, name: 'Hasta', abbr: 'Has', startDeg: 160, endDeg: 520 / 3, row: 4, col: 8 },
  { index: 13, number: 14, name: 'Chitra', abbr: 'Chi', startDeg: 520 / 3, endDeg: 560 / 3, row: 5, col: 8 },
  { index: 14, number: 15, name: 'Swati', abbr: 'Swa', startDeg: 560 / 3, endDeg: 200, row: 6, col: 8 },
  { index: 15, number: 16, name: 'Vishakha', abbr: 'Vis', startDeg: 200, endDeg: 640 / 3, row: 7, col: 8 },
  { index: 16, number: 17, name: 'Anuradha', abbr: 'Anu', startDeg: 640 / 3, endDeg: 680 / 3, row: 8, col: 7 },
  { index: 17, number: 18, name: 'Jyeshtha', abbr: 'Jye', startDeg: 680 / 3, endDeg: 240, row: 8, col: 6 },
  { index: 18, number: 19, name: 'Mula', abbr: 'Mul', startDeg: 240, endDeg: 760 / 3, row: 8, col: 5 },
  { index: 19, number: 20, name: 'Purva Ashadha', abbr: 'PAs', startDeg: 760 / 3, endDeg: 800 / 3, row: 8, col: 4 },
  // Exact A22 Proc_36_10 Uttarashadha / Abhijit / Shravana split
  { index: 20, number: 21, name: 'Uttara Ashadha', abbr: 'UAs', startDeg: 800 / 3, endDeg: 830 / 3, row: 8, col: 3 },
  { index: 21, number: 22, name: 'Abhijit', abbr: 'Abh', startDeg: 830 / 3, endDeg: 280 + 53 / 60 + 20 / 3600, row: 8, col: 2 },
  { index: 22, number: 23, name: 'Shravana', abbr: 'Shr', startDeg: 280 + 53 / 60 + 20 / 3600, endDeg: 880 / 3, row: 8, col: 1 },
  { index: 23, number: 24, name: 'Dhanishtha', abbr: 'Dha', startDeg: 880 / 3, endDeg: 920 / 3, row: 7, col: 0 },
  { index: 24, number: 25, name: 'Shatabhisha', abbr: 'Sha', startDeg: 920 / 3, endDeg: 320, row: 6, col: 0 },
  { index: 25, number: 26, name: 'Purva Bhadrapada', abbr: 'PBh', startDeg: 320, endDeg: 1000 / 3, row: 5, col: 0 },
  { index: 26, number: 27, name: 'Uttara Bhadrapada', abbr: 'UBh', startDeg: 1000 / 3, endDeg: 1040 / 3, row: 4, col: 0 },
  { index: 27, number: 28, name: 'Revati', abbr: 'Rev', startDeg: 1040 / 3, endDeg: 360, row: 3, col: 0 },
];

/** Vinay Jha's 4 Corner Sandhi Zones (Proc_36_10) */
export const SBC_CORNER_ZONES: ReadonlyArray<{
  id: 'NW' | 'NE' | 'SE' | 'SW';
  row: number;
  col: number;
  label: string;
  sanskrit: string;
  startDeg: number;
  endDeg: number;
}> = [
  { id: 'NW', row: 0, col: 0, label: 'A', sanskrit: 'अ', startDeg: 23 + 20 / 60, endDeg: 30 },
  { id: 'NE', row: 0, col: 8, label: 'Aa', sanskrit: 'आ', startDeg: 116 + 40 / 60, endDeg: 123 + 20 / 60 },
  { id: 'SE', row: 8, col: 8, label: 'I', sanskrit: 'इ', startDeg: 210, endDeg: 216 + 40 / 60 },
  { id: 'SW', row: 8, col: 0, label: 'Ee', sanskrit: 'ई', startDeg: 290, endDeg: 296 + 40 / 60 },
];

export interface SbcGridCell {
  row: number;
  col: number;
  key: string; // `${row}-${col}`
  kind: SbcCellKind;
  label: string;
  subLabel?: string;
  fullName: string;
  nakshatraIndex?: number; // 0..27
  rashiIndex?: number; // 0..11
  tithiGroup?: 'Nanda' | 'Bhadra' | 'Jaya' | 'Rikta' | 'Purna';
  cornerId?: 'NW' | 'NE' | 'SE' | 'SW';
}

export interface SbcPlanetRay {
  direction: SbcVedhaDirection;
  label: string;
  isActiveByMotion: boolean;
  cells: Array<{ row: number; col: number; key: string }>;
}

export interface SbcPlanetPlacement {
  planetId: PlanetId;
  abbr: string;
  longitude: number;
  isRetrograde: boolean;
  nature: 'Shubha' | 'Papa';
  natureReason: string;
  row: number;
  col: number;
  cellKey: string;
  cellLabel: string;
  nakshatraIndex: number | null; // null if placed in Corner Sandhi
  isCornerSandhi: boolean;
  rays: SbcPlanetRay[];
  activeHitCellKeys: string[];
}

export interface SbcSensitivePointSummary {
  id: string;
  name: string;
  offsetFromMoon: number; // 0, 9, 15, 17, 18, 22
  nakshatraIndex: number;
  nakshatraName: string;
  nakshatraAbbr: string;
  row: number;
  col: number;
  cellKey: string;
  occupants: Array<{ planetId: PlanetId; nature: 'Shubha' | 'Papa' }>;
  shubhaHits: Array<{ planetId: PlanetId; direction: SbcVedhaDirection }>;
  papaHits: Array<{ planetId: PlanetId; direction: SbcVedhaDirection }>;
  status: 'Protected' | 'Afflicted' | 'Mixed' | 'Clear';
}

export interface SbcNatalAnchorVedha {
  id: 'lagna' | 'moon_rashi' | 'tithi' | 'vara';
  label: string;
  value: string;
  cellKey: string;
  row: number;
  col: number;
  shubhaHits: PlanetId[];
  papaHits: PlanetId[];
  status: 'Protected' | 'Afflicted' | 'Mixed' | 'Clear';
}

export interface SarvatobhadraResult {
  grid: SbcGridCell[][]; // 9x9
  sourceMode: SbcSourceMode;
  vargaId: SbcVargaOption;
  useCornerSandhi: boolean;
  moonTithiExact: number;
  planets: SbcPlanetPlacement[];
  cellOccupants: Record<string, SbcPlanetPlacement[]>;
  cellVedhaHits: Record<
    string,
    Array<{ planetId: PlanetId; nature: 'Shubha' | 'Papa'; direction: SbcVedhaDirection }>
  >;
  sensitivePoints: SbcSensitivePointSummary[];
  natalAnchors: SbcNatalAnchorVedha[];
}

/** Map sidereal longitude (0..360) to 28-Nakshatra index (0..27) using Proc_36_10 boundaries. */
export function get28NakshatraIndex(longitude: number): number {
  const norm = normalize360(longitude);
  for (let i = 0; i < SBC_28_NAKSHATRAS.length; i++) {
    const n = SBC_28_NAKSHATRAS[i];
    if (norm >= n.startDeg && norm < n.endDeg) {
      return n.index;
    }
  }
  return 27;
}

/** Build the complete static 9x9 Sarvatobhadra Chakra cell definitions. */
export function buildSbcGrid(): SbcGridCell[][] {
  const grid: SbcGridCell[][] = Array.from({ length: 9 }, (_, r) =>
    Array.from({ length: 9 }, (_, c) => ({
      row: r,
      col: c,
      key: `${r}-${c}`,
      kind: 'vyanjana' as SbcCellKind,
      label: '',
      fullName: '',
    }))
  );

  // 1. Outer Ring: 28 Nakshatras
  for (const n of SBC_28_NAKSHATRAS) {
    grid[n.row][n.col] = {
      row: n.row,
      col: n.col,
      key: `${n.row}-${n.col}`,
      kind: 'nakshatra',
      label: n.abbr,
      subLabel: String(n.number),
      fullName: `${n.number}. ${n.name}`,
      nakshatraIndex: n.index,
    };
  }

  // 2. 16 Swaras (Vowels) along the two main diagonals (4 outer corners + 12 inner diagonal cells)
  const swaras: Array<{
    r: number;
    c: number;
    label: string;
    sa: string;
    cornerId?: 'NW' | 'NE' | 'SE' | 'SW';
  }> = [
    // Ring 0 corners
    { r: 0, c: 0, label: 'A', sa: 'अ', cornerId: 'NW' },
    { r: 0, c: 8, label: 'Aa', sa: 'आ', cornerId: 'NE' },
    { r: 8, c: 8, label: 'I', sa: 'इ', cornerId: 'SE' },
    { r: 8, c: 0, label: 'Ee', sa: 'ई', cornerId: 'SW' },
    // Ring 1 corners
    { r: 1, c: 1, label: 'U', sa: 'उ' },
    { r: 1, c: 7, label: 'Oo', sa: 'ऊ' },
    { r: 7, c: 7, label: 'Ri', sa: 'ऋ' },
    { r: 7, c: 1, label: 'Rii', sa: 'ॠ' },
    // Ring 2 corners
    { r: 2, c: 2, label: 'Lri', sa: 'ऌ' },
    { r: 2, c: 6, label: 'Lrii', sa: 'ॡ' },
    { r: 6, c: 6, label: 'E', sa: 'ए' },
    { r: 6, c: 2, label: 'Ai', sa: 'ऐ' },
    // Ring 3 corners
    { r: 3, c: 3, label: 'O', sa: 'ओ' },
    { r: 3, c: 5, label: 'Au', sa: 'औ' },
    { r: 5, c: 5, label: 'Am', sa: 'अं' },
    { r: 5, c: 3, label: 'Ah', sa: 'अः' },
  ];
  for (const sw of swaras) {
    grid[sw.r][sw.c] = {
      row: sw.r,
      col: sw.c,
      key: `${sw.r}-${sw.c}`,
      kind: 'swara',
      label: sw.label,
      subLabel: sw.sa,
      fullName: `Swara ${sw.label} (${sw.sa})${sw.cornerId ? ` · ${sw.cornerId} Corner` : ''}`,
      cornerId: sw.cornerId,
    };
  }

  // 3. Ring 1: 20 Classical Consonants (Vyanjana) clockwise
  const consonants: Array<[number, number, string, string]> = [
    // Top (1, 2..6)
    [1, 2, 'Va', 'व'],
    [1, 3, 'Ka', 'क'],
    [1, 4, 'Ha', 'ह'],
    [1, 5, 'Da', 'द'],
    [1, 6, 'Ba', 'ब'],
    // Right (2..6, 7)
    [2, 7, 'Ma', 'म'],
    [3, 7, 'Ta', 'ट'],
    [4, 7, 'Pa', 'प'],
    [5, 7, 'Ra', 'र'],
    [6, 7, 'Tha', 'त'],
    // Bottom (7, 6..2)
    [7, 6, 'Na', 'न'],
    [7, 5, 'Ya', 'य'],
    [7, 4, 'Bha', 'भ'],
    [7, 3, 'Ja', 'ज'],
    [7, 2, 'Kha', 'ख'],
    // Left (6..2, 1)
    [6, 1, 'Ga', 'ग'],
    [5, 1, 'Sa', 'स'],
    [4, 1, 'Dha', 'ड'],
    [3, 1, 'Cha', 'च'],
    [2, 1, 'La', 'ल'],
  ];
  for (const [r, c, label, sa] of consonants) {
    grid[r][c] = {
      row: r,
      col: c,
      key: `${r}-${c}`,
      kind: 'vyanjana',
      label,
      subLabel: sa,
      fullName: `Vyanjana ${label} (${sa})`,
    };
  }

  // 4. Ring 2: 12 Rashis clockwise aligned with Nakshatra perimeter
  const rashis: Array<[number, number, number]> = [
    [3, 2, 0], // Aries
    [2, 3, 1], // Taurus
    [2, 4, 2], // Gemini
    [2, 5, 3], // Cancer
    [3, 6, 4], // Leo
    [4, 6, 5], // Virgo
    [5, 6, 6], // Libra
    [6, 5, 7], // Scorpio
    [6, 4, 8], // Sagittarius
    [6, 3, 9], // Capricorn
    [5, 2, 10], // Aquarius
    [4, 2, 11], // Pisces
  ];
  for (const [r, c, signIdx] of rashis) {
    grid[r][c] = {
      row: r,
      col: c,
      key: `${r}-${c}`,
      kind: 'rashi',
      label: RASHI_NAMES[signIdx].abbr,
      subLabel: String(signIdx + 1),
      fullName: `${RASHI_NAMES[signIdx].en} (${RASHI_NAMES[signIdx].sa})`,
      rashiIndex: signIdx,
    };
  }

  // 5. Center 5 Tithi & Vara (Weekday) Groups
  const tithis: Array<{
    r: number;
    c: number;
    group: 'Nanda' | 'Bhadra' | 'Jaya' | 'Rikta' | 'Purna';
    abbr: string;
    detail: string;
  }> = [
    { r: 3, c: 4, group: 'Nanda', abbr: 'Nan', detail: 'Nanda · Tithi 1/6/11 · Sun, Tue' },
    { r: 4, c: 5, group: 'Bhadra', abbr: 'Bha', detail: 'Bhadra · Tithi 2/7/12 · Mon, Wed' },
    { r: 5, c: 4, group: 'Jaya', abbr: 'Jay', detail: 'Jaya · Tithi 3/8/13 · Thu' },
    { r: 4, c: 3, group: 'Rikta', abbr: 'Rik', detail: 'Rikta · Tithi 4/9/14 · Fri' },
    { r: 4, c: 4, group: 'Purna', abbr: 'Pur', detail: 'Purna · Tithi 5/10/15 · Sat' },
  ];
  for (const t of tithis) {
    grid[t.r][t.c] = {
      row: t.r,
      col: t.c,
      key: `${t.r}-${t.c}`,
      kind: 'tithi',
      label: t.abbr,
      subLabel: t.group,
      fullName: t.detail,
      tithiGroup: t.group,
    };
  }

  return grid;
}

function traceGridRay(
  startRow: number,
  startCol: number,
  dr: number,
  dc: number
): Array<{ row: number; col: number; key: string }> {
  const cells: Array<{ row: number; col: number; key: string }> = [];
  let r = startRow + dr;
  let c = startCol + dc;
  while (r >= 0 && r <= 8 && c >= 0 && c <= 8) {
    cells.push({ row: r, col: c, key: `${r}-${c}` });
    r += dr;
    c += dc;
  }
  return cells;
}

function computeRaysFromOuterCell(
  row: number,
  col: number,
  isRetrograde: boolean
): SbcPlanetRay[] {
  // Corner Sandhi cells: cast along the main diagonal across the chakra
  if ((row === 0 || row === 8) && (col === 0 || col === 8)) {
    const dr = row === 0 ? 1 : -1;
    const dc = col === 0 ? 1 : -1;
    return [
      {
        direction: 'corner',
        label: 'Diagonal Corner Vedha',
        isActiveByMotion: true,
        cells: traceGridRay(row, col, dr, dc),
      },
    ];
  }

  // Standard 28 Nakshatra outer edge cells
  let frontVec: [number, number];
  let dakshinaVec: [number, number]; // Forward / clockwise diagonal (Direct)
  let vamaVec: [number, number]; // Reverse / anti-clockwise diagonal (Retrograde)

  if (row === 0) {
    // Top edge (moving left -> right clockwise)
    frontVec = [1, 0];
    dakshinaVec = [1, 1];
    vamaVec = [1, -1];
  } else if (col === 8) {
    // Right edge (moving top -> bottom clockwise)
    frontVec = [0, -1];
    dakshinaVec = [1, -1];
    vamaVec = [-1, -1];
  } else if (row === 8) {
    // Bottom edge (moving right -> left clockwise)
    frontVec = [-1, 0];
    dakshinaVec = [-1, -1];
    vamaVec = [-1, 1];
  } else {
    // Left edge (col === 0, moving bottom -> top clockwise)
    frontVec = [0, 1];
    dakshinaVec = [-1, 1];
    vamaVec = [1, 1];
  }

  return [
    {
      direction: 'sammukha',
      label: 'Sammukha (Front)',
      isActiveByMotion: true,
      cells: traceGridRay(row, col, frontVec[0], frontVec[1]),
    },
    {
      direction: 'dakshina',
      label: 'Dakshina (Forward/Right)',
      isActiveByMotion: !isRetrograde,
      cells: traceGridRay(row, col, dakshinaVec[0], dakshinaVec[1]),
    },
    {
      direction: 'vama',
      label: 'Vama (Reverse/Left)',
      isActiveByMotion: isRetrograde,
      cells: traceGridRay(row, col, vamaVec[0], vamaVec[1]),
    },
  ];
}

function getTithiGroup(tithiNumber1To30: number): 'Nanda' | 'Bhadra' | 'Jaya' | 'Rikta' | 'Purna' {
  const rem = ((tithiNumber1To30 - 1) % 5) + 1;
  if (rem === 1) return 'Nanda';
  if (rem === 2) return 'Bhadra';
  if (rem === 3) return 'Jaya';
  if (rem === 4) return 'Rikta';
  return 'Purna';
}

function getVaraGroup(varaName: string): 'Nanda' | 'Bhadra' | 'Jaya' | 'Rikta' | 'Purna' {
  const lower = varaName.toLowerCase();
  if (lower.includes('sun') || lower.includes('ravi') || lower.includes('tue') || lower.includes('mangal')) {
    return 'Nanda';
  }
  if (lower.includes('mon') || lower.includes('soma') || lower.includes('wed') || lower.includes('budha')) {
    return 'Bhadra';
  }
  if (lower.includes('thu') || lower.includes('guru')) {
    return 'Jaya';
  }
  if (lower.includes('fri') || lower.includes('shukra')) {
    return 'Rikta';
  }
  return 'Purna';
}

const TITHI_GROUP_COORDS: Record<
  'Nanda' | 'Bhadra' | 'Jaya' | 'Rikta' | 'Purna',
  [number, number]
> = {
  Nanda: [3, 4],
  Bhadra: [4, 5],
  Jaya: [5, 4],
  Rikta: [4, 3],
  Purna: [4, 4],
};

const RASHI_COORDS: Record<number, [number, number]> = {
  0: [3, 2],
  1: [2, 3],
  2: [2, 4],
  3: [2, 5],
  4: [3, 6],
  5: [4, 6],
  6: [5, 6],
  7: [6, 5],
  8: [6, 4],
  9: [6, 3],
  10: [5, 2],
  11: [4, 2],
};

const VARGA_DIVISION_NUM: Record<SbcVargaOption, number> = {
  D1: 1,
  D9: 9,
  D10: 10,
  D60: 60,
};

export function computeSarvatobhadraChakra(
  natalChart: ChartCalculationResult,
  transitChart: ChartCalculationResult,
  options: {
    sourceMode: SbcSourceMode;
    vargaId: SbcVargaOption;
    useCornerSandhi: boolean;
  }
): SarvatobhadraResult {
  const grid = buildSbcGrid();
  const activeChart = options.sourceMode === 'natal' ? natalChart : transitChart;
  const division = VARGA_DIVISION_NUM[options.vargaId];

  // Exact A22 Tithi (0..30) for Moon Shubha/Papa rule: Papa if tithi <= 7.5 || tithi >= 22.5
  const sunLon = activeChart.planets[0].longitude;
  const moonLon = activeChart.planets[1].longitude;
  const moonTithiExact = normalize360(moonLon - sunLon) / 12;
  const moonIsPapa = moonTithiExact <= 7.5 || moonTithiExact >= 22.5;

  const papaBaseSet = new Set<PlanetId>(['Sun', 'Mars', 'Saturn', 'Rahu', 'Ketu']);
  if (moonIsPapa) papaBaseSet.add('Moon');

  // Mercury Shubha unless conjoined exclusively with malefics in activeChart
  const mercSign = activeChart.planets[3].signIndex;
  const mercWithMalefic = activeChart.planets.some(
    (p) => p.id !== 'Mercury' && p.signIndex === mercSign && papaBaseSet.has(p.id)
  );
  const mercWithBenefic = activeChart.planets.some(
    (p) =>
      (p.id === 'Jupiter' || p.id === 'Venus' || (p.id === 'Moon' && !moonIsPapa)) &&
      p.signIndex === mercSign
  );
  const mercuryIsPapa = mercWithMalefic && !mercWithBenefic;

  const cellOccupants: Record<string, SbcPlanetPlacement[]> = {};
  const cellVedhaHits: Record<
    string,
    Array<{ planetId: PlanetId; nature: 'Shubha' | 'Papa'; direction: SbcVedhaDirection }>
  > = {};

  const planets: SbcPlanetPlacement[] = activeChart.planets.map((p) => {
    const lon =
      division === 1
        ? normalize360(p.longitude)
        : computeDivisionalPosition(p.longitude, division).vargaLon;

    // Classify Shubha vs Papa per A22
    let nature: 'Shubha' | 'Papa';
    let natureReason: string;
    if (p.id === 'Jupiter' || p.id === 'Venus') {
      nature = 'Shubha';
      natureReason = 'Natural benefic';
    } else if (p.id === 'Moon') {
      nature = moonIsPapa ? 'Papa' : 'Shubha';
      natureReason = moonIsPapa
        ? `Dark/weak Moon (Tithi ${moonTithiExact.toFixed(1)} ≤ 7.5 or ≥ 22.5)`
        : `Bright Moon (Tithi ${moonTithiExact.toFixed(1)} in 7.5–22.5)`;
    } else if (p.id === 'Mercury') {
      nature = mercuryIsPapa ? 'Papa' : 'Shubha';
      natureReason = mercuryIsPapa
        ? 'Afflicted by malefic conjunction'
        : 'Unafflicted Mercury';
    } else {
      nature = 'Papa';
      natureReason = 'Natural malefic';
    }

    // Optional Vinay Jha 4-Corner Sandhi mapping
    let matchedCorner: (typeof SBC_CORNER_ZONES)[number] | undefined;
    if (options.useCornerSandhi) {
      matchedCorner = SBC_CORNER_ZONES.find(
        (z) => lon >= z.startDeg && lon < z.endDeg
      );
    }

    let row: number;
    let col: number;
    let cellLabel: string;
    let nakshatraIndex: number | null;
    let isCornerSandhi = false;

    if (matchedCorner) {
      row = matchedCorner.row;
      col = matchedCorner.col;
      cellLabel = `${matchedCorner.id} Corner (${matchedCorner.label})`;
      nakshatraIndex = null;
      isCornerSandhi = true;
    } else {
      const nIdx = get28NakshatraIndex(lon);
      const nDef = SBC_28_NAKSHATRAS[nIdx];
      row = nDef.row;
      col = nDef.col;
      cellLabel = nDef.name;
      nakshatraIndex = nIdx;
    }

    const cellKey = `${row}-${col}`;
    const rays = computeRaysFromOuterCell(row, col, p.isRetrograde);
    const activeHitCellKeys: string[] = [];

    for (const ray of rays) {
      if (!ray.isActiveByMotion) continue;
      for (const hit of ray.cells) {
        activeHitCellKeys.push(hit.key);
        if (!cellVedhaHits[hit.key]) cellVedhaHits[hit.key] = [];
        cellVedhaHits[hit.key].push({
          planetId: p.id,
          nature,
          direction: ray.direction,
        });
      }
    }

    const placement: SbcPlanetPlacement = {
      planetId: p.id,
      abbr: p.abbr,
      longitude: lon,
      isRetrograde: p.isRetrograde,
      nature,
      natureReason,
      row,
      col,
      cellKey,
      cellLabel,
      nakshatraIndex,
      isCornerSandhi,
      rays,
      activeHitCellKeys,
    };

    if (!cellOccupants[cellKey]) cellOccupants[cellKey] = [];
    cellOccupants[cellKey].push(placement);
    return placement;
  });

  // 6 Sensitive 28-Nakshatra Tara Points from Natal Moon
  const natalMoon28Idx = get28NakshatraIndex(natalChart.planets[1].longitude);
  const taraSpecs: ReadonlyArray<{ id: string; name: string; offset: number }> = [
    { id: 'janma', name: 'Janma (Birth Star)', offset: 0 },
    { id: 'karma', name: 'Karma (Action / Career)', offset: 9 },
    { id: 'sanghatika', name: 'Sanghatika (Friction / Group)', offset: 15 },
    { id: 'samudayika', name: 'Samudayika (Collective)', offset: 17 },
    { id: 'adhana', name: 'Adhana (Foundation)', offset: 18 },
    { id: 'vinasha', name: 'Vinasha (Vulnerability)', offset: 22 },
  ];

  const sensitivePoints: SbcSensitivePointSummary[] = taraSpecs.map((spec) => {
    const idx = (natalMoon28Idx + spec.offset) % 28;
    const def = SBC_28_NAKSHATRAS[idx];
    const key = `${def.row}-${def.col}`;
    const occ = (cellOccupants[key] ?? []).map((p) => ({
      planetId: p.planetId,
      nature: p.nature,
    }));
    const hits = cellVedhaHits[key] ?? [];
    const shubhaHits = hits
      .filter((h) => h.nature === 'Shubha')
      .map((h) => ({ planetId: h.planetId, direction: h.direction }));
    const papaHits = hits
      .filter((h) => h.nature === 'Papa')
      .map((h) => ({ planetId: h.planetId, direction: h.direction }));

    const totalShubha =
      shubhaHits.length + occ.filter((o) => o.nature === 'Shubha').length;
    const totalPapa =
      papaHits.length + occ.filter((o) => o.nature === 'Papa').length;

    let status: SbcSensitivePointSummary['status'] = 'Clear';
    if (totalShubha > 0 && totalPapa > 0) status = 'Mixed';
    else if (totalPapa > 0) status = 'Afflicted';
    else if (totalShubha > 0) status = 'Protected';

    return {
      id: spec.id,
      name: spec.name,
      offsetFromMoon: spec.offset,
      nakshatraIndex: idx,
      nakshatraName: def.name,
      nakshatraAbbr: def.abbr,
      row: def.row,
      col: def.col,
      cellKey: key,
      occupants: occ,
      shubhaHits,
      papaHits,
      status,
    };
  });

  // Natal Rashi (Lagna & Moon), Tithi & Vara Vedha anchors
  const makeAnchor = (
    id: SbcNatalAnchorVedha['id'],
    label: string,
    value: string,
    coords: [number, number]
  ): SbcNatalAnchorVedha => {
    const [row, col] = coords;
    const cellKey = `${row}-${col}`;
    const hits = cellVedhaHits[cellKey] ?? [];
    const shubhaHits = Array.from(
      new Set(hits.filter((h) => h.nature === 'Shubha').map((h) => h.planetId))
    );
    const papaHits = Array.from(
      new Set(hits.filter((h) => h.nature === 'Papa').map((h) => h.planetId))
    );
    let status: SbcNatalAnchorVedha['status'] = 'Clear';
    if (shubhaHits.length > 0 && papaHits.length > 0) status = 'Mixed';
    else if (papaHits.length > 0) status = 'Afflicted';
    else if (shubhaHits.length > 0) status = 'Protected';

    return { id, label, value, cellKey, row, col, shubhaHits, papaHits, status };
  };

  const natalTithiGroup = getTithiGroup(natalChart.panchanga.tithiNumber);
  const natalVaraGroup = getVaraGroup(natalChart.panchanga.vara);

  const natalAnchors: SbcNatalAnchorVedha[] = [
    makeAnchor(
      'lagna',
      'Natal Lagna Rashi',
      natalChart.ascendant.signName,
      RASHI_COORDS[natalChart.ascendant.signIndex]
    ),
    makeAnchor(
      'moon_rashi',
      'Natal Moon Rashi',
      natalChart.planets[1].signName,
      RASHI_COORDS[natalChart.planets[1].signIndex]
    ),
    makeAnchor(
      'tithi',
      'Natal Tithi Group',
      `${natalTithiGroup} (${natalChart.panchanga.tithiName})`,
      TITHI_GROUP_COORDS[natalTithiGroup]
    ),
    makeAnchor(
      'vara',
      'Natal Vara Group',
      `${natalVaraGroup} (${natalChart.panchanga.vara})`,
      TITHI_GROUP_COORDS[natalVaraGroup]
    ),
  ];

  return {
    grid,
    sourceMode: options.sourceMode,
    vargaId: options.vargaId,
    useCornerSandhi: options.useCornerSandhi,
    moonTithiExact,
    planets,
    cellOccupants,
    cellVedhaHits,
    sensitivePoints,
    natalAnchors,
  };
}

// ===========================================================================
// C. 3-RING SUDARSHANA CHAKRA (A21) + YEAR / MONTH / DAY PROGRESSION
// ===========================================================================

export interface SudarshanaSector {
  house: number; // 1..12
  signIndex: number; // 0..11
  signName: string;
  signAbbr: string;
  planets: Array<{
    id: PlanetId;
    abbr: string;
    isRetrograde: boolean;
    degreeInSign: number;
  }>;
}

export interface SudarshanaProgressionLevel {
  level: 'Year' | 'Month' | 'Day';
  runningNumber: number; // e.g. Year 41, Month 7, Day-Period 3
  activeHouse: number; // 1..12
  lagnaSignName: string;
  moonSignName: string;
  sunSignName: string;
  spanLabel: string;
}

export type SudarshanaBasis =
  | { kind: 'varga'; division: number }
  | { kind: 'arudha' }
  | { kind: 'karakamsha' };

export interface SudarshanaChakraResult {
  basis: SudarshanaBasis;
  basisCode: string;
  basisLabel: string;
  innerRingLabel: string;
  innerRingShort: string;
  lagnaRing: SudarshanaSector[]; // Inner ring (H1 = Basis Lagna / AL / KL)
  moonRing: SudarshanaSector[]; // Middle ring (H1 = Basis Moon)
  sunRing: SudarshanaSector[]; // Outer ring (H1 = Basis Sun)
  ageYears: number;
  isPreBirth: boolean;
  yearProgression: SudarshanaProgressionLevel;
  monthProgression: SudarshanaProgressionLevel;
  dayProgression: SudarshanaProgressionLevel;
}

const SURYA_SIDDHANTA_SOLAR_YEAR_DAYS = 365.25875648;

function jdToIsoDate(jdUT: number, utcOffsetHours: number): string {
  const localJD = jdUT + utcOffsetHours / 24;
  const z = Math.floor(localJD + 0.5);
  const a =
    z < 2299161
      ? z
      : (() => {
          const alpha = Math.floor((z - 1867216.25) / 36524.25);
          return z + 1 + alpha - Math.floor(alpha / 4);
        })();
  const b = a + 1524;
  const c = Math.floor((b - 122.1) / 365.25);
  const d = Math.floor(365.25 * c);
  const e = Math.floor((b - d) / 30.6001);

  const day = b - d - Math.floor(30.6001 * e);
  const month = e < 14 ? e - 1 : e - 13;
  const year = month > 2 ? c - 4716 : c - 4715;
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function computeSudarshanaChakra(
  natalChart: ChartCalculationResult,
  transitChart: ChartCalculationResult,
  basis: SudarshanaBasis = { kind: 'varga', division: 1 }
): SudarshanaChakraResult {
  let lagnaBase: number;
  let moonBase: number;
  let sunBase: number;
  let basisCode: string;
  let basisLabel: string;
  let innerRingLabel: string;
  let innerRingShort: string;

  let basisPlanets: Array<{
    id: PlanetId;
    abbr: string;
    isRetrograde: boolean;
    signIndex: number;
    degreeInSign: number;
  }>;

  if (basis.kind === 'arudha') {
    const arudhaList = computeArudhaPadas(natalChart);
    const al = arudhaList[0];
    lagnaBase = al.arudhaSignIndex;
    moonBase = natalChart.planets[1].signIndex;
    sunBase = natalChart.planets[0].signIndex;
    basisCode = 'AL';
    basisLabel = `Arudha Lagna (AL · ${al.arudhaSignName})`;
    innerRingLabel = 'Arudha Lagna (AL)';
    innerRingShort = 'AL';
    basisPlanets = natalChart.planets.map((p) => ({
      id: p.id,
      abbr: p.abbr,
      isRetrograde: p.isRetrograde,
      signIndex: p.signIndex,
      degreeInSign: p.degreeInSign,
    }));
  } else if (basis.kind === 'karakamsha') {
    const akInfo = findAtmakarakaInfo(natalChart);
    lagnaBase = akInfo.d9SignIndex;
    basisPlanets = natalChart.planets.map((p) => {
      const pos = computeDivisionalPosition(p.longitude, 9);
      return {
        id: p.id,
        abbr: p.abbr,
        isRetrograde: p.isRetrograde,
        signIndex: pos.vargaSign,
        degreeInSign: pos.vargaDegInSign,
      };
    });
    sunBase = basisPlanets[0].signIndex;
    moonBase = basisPlanets[1].signIndex;
    basisCode = 'KL';
    basisLabel = `Karakamsha (KL · AK ${akInfo.planetId} D9 ${akInfo.d9SignName})`;
    innerRingLabel = 'Karakamsha (KL)';
    innerRingShort = 'KL';
  } else {
    const D = Math.max(1, Math.min(60, Math.round(basis.division)));
    const meta = getVargaMeta(D);
    if (D === 1) {
      lagnaBase = natalChart.ascendant.signIndex;
      basisPlanets = natalChart.planets.map((p) => ({
        id: p.id,
        abbr: p.abbr,
        isRetrograde: p.isRetrograde,
        signIndex: p.signIndex,
        degreeInSign: p.degreeInSign,
      }));
    } else {
      lagnaBase = computeDivisionalPosition(natalChart.ascendant.longitude, D).vargaSign;
      basisPlanets = natalChart.planets.map((p) => {
        const pos = computeDivisionalPosition(p.longitude, D);
        return {
          id: p.id,
          abbr: p.abbr,
          isRetrograde: p.isRetrograde,
          signIndex: pos.vargaSign,
          degreeInSign: pos.vargaDegInSign,
        };
      });
    }
    sunBase = basisPlanets[0].signIndex;
    moonBase = basisPlanets[1].signIndex;
    basisCode = meta.code;
    basisLabel = `${meta.code} · ${meta.name}`;
    innerRingLabel = D === 1 ? 'Lagna Ring' : `${meta.code} Lagna`;
    innerRingShort = D === 1 ? 'Lag' : `${meta.code}L`;
  }

  const buildRing = (baseSign: number): SudarshanaSector[] => {
    const sectors: SudarshanaSector[] = [];
    for (let h = 1; h <= 12; h++) {
      const signIndex = (baseSign + h - 1) % 12;
      const occupants = basisPlanets
        .filter((p) => p.signIndex === signIndex)
        .map((p) => ({
          id: p.id,
          abbr: p.abbr,
          isRetrograde: p.isRetrograde,
          degreeInSign: p.degreeInSign,
        }));
      sectors.push({
        house: h,
        signIndex,
        signName: RASHI_NAMES[signIndex].en,
        signAbbr: RASHI_NAMES[signIndex].abbr,
        planets: occupants,
      });
    }
    return sectors;
  };

  const lagnaRing = buildRing(lagnaBase);
  const moonRing = buildRing(moonBase);
  const sunRing = buildRing(sunBase);

  const rawElapsedDays = transitChart.julianDayUT - natalChart.julianDayUT;
  const isPreBirth = rawElapsedDays < 0;
  const elapsedDays = Math.max(0, rawElapsedDays);
  const ageYears = rawElapsedDays / SURYA_SIDDHANTA_SOLAR_YEAR_DAYS;

  // 1. Year Progression (1 sign / solar year from birth)
  const completedYears = Math.floor(elapsedDays / SURYA_SIDDHANTA_SOLAR_YEAR_DAYS);
  const yearHouse = (completedYears % 12) + 1;
  const yearStartJD =
    natalChart.julianDayUT + completedYears * SURYA_SIDDHANTA_SOLAR_YEAR_DAYS;
  const yearEndJD = yearStartJD + SURYA_SIDDHANTA_SOLAR_YEAR_DAYS;

  // 2. Month Progression (1 sign / month within active year, starting from active Year sign)
  const monthDays = SURYA_SIDDHANTA_SOLAR_YEAR_DAYS / 12;
  const daysIntoYear = elapsedDays - completedYears * SURYA_SIDDHANTA_SOLAR_YEAR_DAYS;
  const completedMonths = Math.min(11, Math.floor(daysIntoYear / monthDays));
  const monthHouse = ((yearHouse - 1 + completedMonths) % 12) + 1;
  const monthStartJD = yearStartJD + completedMonths * monthDays;
  const monthEndJD = monthStartJD + monthDays;

  // 3. Day Progression (1 sign / ~2.5365 days within active month, starting from active Month sign)
  const dayPeriodDays = monthDays / 12;
  const daysIntoMonth = daysIntoYear - completedMonths * monthDays;
  const completedDayPeriods = Math.min(11, Math.floor(daysIntoMonth / dayPeriodDays));
  const dayHouse = ((monthHouse - 1 + completedDayPeriods) % 12) + 1;
  const dayStartJD = monthStartJD + completedDayPeriods * dayPeriodDays;
  const dayEndJD = dayStartJD + dayPeriodDays;

  const utcOffset = natalChart.input.utcOffset;

  const makeLevel = (
    level: 'Year' | 'Month' | 'Day',
    runningNumber: number,
    activeHouse: number,
    startJD: number,
    endJD: number
  ): SudarshanaProgressionLevel => ({
    level,
    runningNumber,
    activeHouse,
    lagnaSignName: RASHI_NAMES[(lagnaBase + activeHouse - 1) % 12].en,
    moonSignName: RASHI_NAMES[(moonBase + activeHouse - 1) % 12].en,
    sunSignName: RASHI_NAMES[(sunBase + activeHouse - 1) % 12].en,
    spanLabel: `${jdToIsoDate(startJD, utcOffset)} → ${jdToIsoDate(endJD, utcOffset)}`,
  });

  return {
    basis,
    basisCode,
    basisLabel,
    innerRingLabel,
    innerRingShort,
    lagnaRing,
    moonRing,
    sunRing,
    ageYears,
    isPreBirth,
    yearProgression: makeLevel('Year', completedYears + 1, yearHouse, yearStartJD, yearEndJD),
    monthProgression: makeLevel('Month', completedMonths + 1, monthHouse, monthStartJD, monthEndJD),
    dayProgression: makeLevel('Day', completedDayPeriods + 1, dayHouse, dayStartJD, dayEndJD),
  };
}
