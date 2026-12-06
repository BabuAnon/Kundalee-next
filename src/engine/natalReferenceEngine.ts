/**
 * Pure Vinay Jha (Phalit.exe v9.6.3) Natal Reference Suite — Update v1.5
 *
 * Implements the 7 classical natal reference calculators from Phalit.exe's
 * `Vargas`, `Show`, `Extras`, and `Vimshottari` menus without modifying any
 * parity-locked ephemeris, bala, dasha, or varga core modules:
 *
 * 1. Deities of Divisional Charts (D2, D3, D4, D7, D9, D10, D12, D16, D20,
 *    D24, D27, D30, D40, D45, D60 — all 60 Ghora..Indurekha deities)
 * 2. Intra-Varga Planetary Longitudes (0°00'00"–29°59'59", Nakshatra & Pada)
 * 3. Detailed 12 Bhava Arudha Positions (AL/A1..UL/A12 with Occupants)
 * 4. Graha Rashmi / Planetary Rays (BPHS / Saravali Sun–Saturn rays & Total)
 * 5. Vargottama Detector & Multi-Varga Dignity (D1=D9, x/16, y/60 & Amshas)
 * 6. Khara Drekkana (22nd Drekkana) & 64th Navamsha (Lagna & Moon, Ancient D9)
 * 7. Jupiter Year / Barhaspatya Samvatsara (Surya Siddhanta Ch. 1 v. 55)
 *
 * 100% deterministic client-side TypeScript. Zero AI/external API calls.
 */

import { computeBalaAnalysis } from './balaEngine';
import {
  ClassicalPlanetId,
  RASHI_LORDS,
  UchchadiInfo,
  computeUchchadiMap,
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
  SuryaSiddhantaConfig,
  getNakshatraInfo,
  normalize360,
  positiveMod,
} from './suryaSiddhanta';
import {
  CLASSICAL_SEVEN_IDS,
  SHODASHAVARGA_DIVISIONS,
  computeDivisionalPosition,
  computeVargaUchchadi,
} from './vargaEngine';
import { VargaId, computeVargaSign } from './vargas';

// ============================================================================
// 1. DEITIES OF DIVISIONAL CHARTS (Vargas → Deities of divisional charts)
// ============================================================================

export type DeityVargaId =
  | 'D2'
  | 'D3'
  | 'D4'
  | 'D7'
  | 'D9'
  | 'D10'
  | 'D12'
  | 'D16'
  | 'D20'
  | 'D24'
  | 'D27'
  | 'D30'
  | 'D40'
  | 'D45'
  | 'D60';

export const DEITY_VARGA_IDS: ReadonlyArray<DeityVargaId> = [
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

export const DEITY_VARGA_BY_DIVISION: Partial<Record<number, DeityVargaId>> = {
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

export interface ShashtiamshaDeityEntry {
  number: number; // 1..60
  name: string;
  nature: 'Benefic' | 'Malefic';
}

/**
 * All 60 Classical BPHS Shashtiamsha (D60) Presiding Deities (Ghora #1 through Indurekha #60).
 * Applied forward (1..60) in Odd signs and reversed (60..1) in Even signs per Ancient + Arsha.
 */
export const BPHS_SHASHTIAMSHA_DEITIES: ReadonlyArray<ShashtiamshaDeityEntry> = [
  { number: 1, name: 'Ghora', nature: 'Malefic' },
  { number: 2, name: 'Rakshasa', nature: 'Malefic' },
  { number: 3, name: 'Deva', nature: 'Benefic' },
  { number: 4, name: 'Kubera', nature: 'Benefic' },
  { number: 5, name: 'Yaksha', nature: 'Benefic' },
  { number: 6, name: 'Kinnara', nature: 'Benefic' },
  { number: 7, name: 'Bhrashta', nature: 'Malefic' },
  { number: 8, name: 'Kulaghna', nature: 'Malefic' },
  { number: 9, name: 'Garala', nature: 'Malefic' },
  { number: 10, name: 'Vahni', nature: 'Malefic' },
  { number: 11, name: 'Maya', nature: 'Malefic' },
  { number: 12, name: 'Purishaka', nature: 'Malefic' },
  { number: 13, name: 'Apampati', nature: 'Benefic' },
  { number: 14, name: 'Marutwan', nature: 'Benefic' },
  { number: 15, name: 'Kala', nature: 'Malefic' },
  { number: 16, name: 'Sarpa', nature: 'Malefic' },
  { number: 17, name: 'Amrita', nature: 'Benefic' },
  { number: 18, name: 'Indu', nature: 'Benefic' },
  { number: 19, name: 'Mridu', nature: 'Benefic' },
  { number: 20, name: 'Komala', nature: 'Benefic' },
  { number: 21, name: 'Heramba', nature: 'Benefic' },
  { number: 22, name: 'Brahma', nature: 'Benefic' },
  { number: 23, name: 'Vishnu', nature: 'Benefic' },
  { number: 24, name: 'Maheshwara', nature: 'Benefic' },
  { number: 25, name: 'Deva', nature: 'Benefic' },
  { number: 26, name: 'Ardra', nature: 'Benefic' },
  { number: 27, name: 'Kalinasha', nature: 'Benefic' },
  { number: 28, name: 'Kshitishwara', nature: 'Benefic' },
  { number: 29, name: 'Kamalakara', nature: 'Benefic' },
  { number: 30, name: 'Gulika', nature: 'Malefic' },
  { number: 31, name: 'Mrityu', nature: 'Malefic' },
  { number: 32, name: 'Kala', nature: 'Malefic' },
  { number: 33, name: 'Davagni', nature: 'Malefic' },
  { number: 34, name: 'Ghora', nature: 'Malefic' },
  { number: 35, name: 'Yama', nature: 'Malefic' },
  { number: 36, name: 'Kantaka', nature: 'Malefic' },
  { number: 37, name: 'Sudha', nature: 'Benefic' },
  { number: 38, name: 'Amrita', nature: 'Benefic' },
  { number: 39, name: 'Purnachandra', nature: 'Benefic' },
  { number: 40, name: 'Vishadagdha', nature: 'Malefic' },
  { number: 41, name: 'Kulanasha', nature: 'Malefic' },
  { number: 42, name: 'Vamshakshaya', nature: 'Malefic' },
  { number: 43, name: 'Utpata', nature: 'Malefic' },
  { number: 44, name: 'Kala', nature: 'Malefic' },
  { number: 45, name: 'Saumya', nature: 'Benefic' },
  { number: 46, name: 'Komala', nature: 'Benefic' },
  { number: 47, name: 'Shitala', nature: 'Benefic' },
  { number: 48, name: 'Karaladamshtra', nature: 'Malefic' },
  { number: 49, name: 'Chandramukhi', nature: 'Benefic' },
  { number: 50, name: 'Praveena', nature: 'Benefic' },
  { number: 51, name: 'Kalapavaka', nature: 'Malefic' },
  { number: 52, name: 'Dandayudha', nature: 'Malefic' },
  { number: 53, name: 'Nirmala', nature: 'Benefic' },
  { number: 54, name: 'Shubha', nature: 'Benefic' },
  { number: 55, name: 'Ashubha', nature: 'Malefic' },
  { number: 56, name: 'Atishitala', nature: 'Benefic' },
  { number: 57, name: 'Sudha', nature: 'Benefic' },
  { number: 58, name: 'Payaswini', nature: 'Benefic' },
  { number: 59, name: 'Bhramana', nature: 'Malefic' },
  { number: 60, name: 'Indurekha', nature: 'Benefic' },
];

const D3_DEITIES = ['Narada', 'Agastya', 'Durvasa'] as const;
const D4_DEITIES = ['Sanaka', 'Sanandana', 'Sanatkumara', 'Sanatana'] as const;
const D7_RASA_DEITIES = [
  'Kshara',
  'Kshira',
  'Dadhi',
  'Ajya',
  'Ikshurasa',
  'Madya',
  'Shuddhajala',
] as const;
const D9_DEITIES = ['Deva', 'Manushya', 'Rakshasa'] as const;
const D10_DIKPALA_DEITIES = [
  'Indra',
  'Agni',
  'Yama',
  'Rakshasa',
  'Varuna',
  'Vayu',
  'Kubera',
  'Ishana',
  'Brahma',
  'Ananta',
] as const;
const D12_DEITIES = ['Ganesha', 'Ashwini Kumaras', 'Yama', 'Sarpa'] as const;
const D16_DEITIES = ['Brahma', 'Vishnu', 'Shiva', 'Surya'] as const;
const D20_ODD_SHAKTI_DEITIES = [
  'Kali',
  'Gauri',
  'Jaya',
  'Lakshmi',
  'Vijaya',
  'Vimala',
  'Sati',
  'Tara',
  'Jwalamukhi',
  'Shweta',
  'Lalita',
  'Bagalamukhi',
  'Pratyangira',
  'Shachi',
  'Raudri',
  'Bhavani',
  'Varada',
  'Jaya',
  'Tripura',
  'Sumukhi',
] as const;
const D20_EVEN_SHAKTI_DEITIES = [
  'Daya',
  'Medha',
  'Chhinnamasta',
  'Pishachini',
  'Dhumavati',
  'Matangi',
  'Bala',
  'Bhadra',
  'Aruna',
  'Anala',
  'Pingala',
  'Chhuchhuka',
  'Ghora',
  'Varahi',
  'Vaishnavi',
  'Sita',
  'Bhuvaneshi',
  'Bhairavi',
  'Mangala',
  'Aparajita',
] as const;
const D24_DEITIES = [
  'Skanda',
  'Parshudhara',
  'Anala',
  'Vishwakarma',
  'Bhaga',
  'Mitra',
  'Maya',
  'Antaka',
  'Vrishadhwaja',
  'Govinda',
  'Madana',
  'Ganesha',
] as const;
const D27_NAKSHATRA_DEITIES = [
  'Ashwini Kumaras',
  'Yama',
  'Agni',
  'Brahma',
  'Chandra',
  'Rudra',
  'Aditi',
  'Brihaspati',
  'Sarpa',
  'Pitris',
  'Bhaga',
  'Aryaman',
  'Savitri',
  'Tvashta',
  'Vayu',
  'Indragni',
  'Mitra',
  'Indra',
  'Nirriti',
  'Apas',
  'Vishwadevas',
  'Vishnu',
  'Vasus',
  'Varuna',
  'Aja Ekapada',
  'Ahirbudhnya',
  'Pushan',
] as const;
const D40_DEITIES = [
  'Vishnu',
  'Chandra',
  'Marichi',
  'Tvashta',
  'Dhata',
  'Shiva',
  'Ravi',
  'Yama',
  'Yaksha',
  'Gandharva',
  'Kala',
  'Varuna',
] as const;
const D45_MOVABLE_DEITIES = ['Brahma', 'Shiva', 'Vishnu'] as const;
const D45_FIXED_DEITIES = ['Shiva', 'Vishnu', 'Brahma'] as const;
const D45_DUAL_DEITIES = ['Vishnu', 'Brahma', 'Shiva'] as const;

export interface VargaDeityCell {
  vargaId: DeityVargaId;
  deity: string;
  signIndex: number;
  signName: string;
  signAbbr: string;
  partNumber: number; // 1-indexed part within sign
  effectiveDeityIndex: number; // 1-indexed deity index (accounts for even-sign reversal)
  evenReversed: boolean;
  nature?: 'Benefic' | 'Malefic'; // D60 Benefic/Malefic flag
}

export interface VargaDeityBodyRow {
  bodyId: 'Lagna' | PlanetId;
  abbr: string;
  label: string;
  d1SignName: string;
  d1SignAbbr: string;
  isOddD1Sign: boolean;
  cells: Record<DeityVargaId, VargaDeityCell>;
}

/**
 * Resolve the exact BPHS presiding deity for a longitude in any deity-bearing
 * Shodashavarga (D2..D60), strictly consistent with locked Ancient + Arsha Vargas.
 */
export function computeVargaDeityCell(
  longitude: number,
  vargaId: DeityVargaId
): VargaDeityCell {
  const norm = normalize360(longitude);
  const rashi = Math.floor(norm / 30) % 12;
  const isOddSign = rashi % 2 === 0; // Aries(0)=1st=Odd
  const modality = rashi % 3; // 0=Movable, 1=Fixed, 2=Dual
  const v = computeVargaSign(norm, vargaId);
  const part = v.partIndex;
  const signMeta = RASHI_NAMES[v.signIndex];

  let deity = '';
  let effectiveIdx = part;
  let evenReversed = false;
  let nature: 'Benefic' | 'Malefic' | undefined;

  switch (vargaId) {
    case 'D2': {
      // Solar Hora (Leo=4) -> Devas; Lunar Hora (Cancer=3) -> Pitris
      deity = v.signIndex === 4 ? 'Devas' : 'Pitris';
      evenReversed = !isOddSign;
      effectiveIdx = v.signIndex === 4 ? 0 : 1;
      break;
    }

    case 'D3': {
      deity = D3_DEITIES[part % 3];
      effectiveIdx = part % 3;
      break;
    }

    case 'D4': {
      deity = D4_DEITIES[part % 4];
      effectiveIdx = part % 4;
      break;
    }

    case 'D7': {
      evenReversed = !isOddSign;
      effectiveIdx = isOddSign ? part : 6 - part;
      deity = D7_RASA_DEITIES[effectiveIdx % 7];
      break;
    }

    case 'D9': {
      evenReversed = !isOddSign;
      // effectivePada = isOddSign ? pada : 10 - pada; (effectivePada - 1) === effectiveIdx
      effectiveIdx = isOddSign ? part : 8 - part;
      deity = D9_DEITIES[effectiveIdx % 3];
      break;
    }

    case 'D10': {
      evenReversed = !isOddSign;
      effectiveIdx = isOddSign ? part : 9 - part;
      deity = D10_DIKPALA_DEITIES[effectiveIdx % 10];
      break;
    }

    case 'D12': {
      effectiveIdx = part % 4;
      deity = D12_DEITIES[effectiveIdx];
      break;
    }

    case 'D16': {
      evenReversed = !isOddSign;
      effectiveIdx = isOddSign ? part : 15 - part;
      deity = D16_DEITIES[effectiveIdx % 4];
      break;
    }

    case 'D20': {
      evenReversed = !isOddSign;
      effectiveIdx = isOddSign ? part : 19 - part;
      deity = isOddSign
        ? D20_ODD_SHAKTI_DEITIES[part % 20]
        : D20_EVEN_SHAKTI_DEITIES[effectiveIdx % 20];
      break;
    }

    case 'D24': {
      evenReversed = !isOddSign;
      effectiveIdx = isOddSign ? part : 23 - part;
      deity = D24_DEITIES[effectiveIdx % 12];
      break;
    }

    case 'D27': {
      evenReversed = !isOddSign;
      effectiveIdx = isOddSign ? part : 26 - part;
      deity = D27_NAKSHATRA_DEITIES[effectiveIdx % 27];
      break;
    }

    case 'D30': {
      evenReversed = !isOddSign;
      const degInSign = norm - rashi * 30;
      if (isOddSign) {
        if (degInSign < 5) {
          deity = 'Agni';
          effectiveIdx = 0;
        } else if (degInSign < 10) {
          deity = 'Vayu';
          effectiveIdx = 1;
        } else if (degInSign < 18) {
          deity = 'Indra';
          effectiveIdx = 2;
        } else if (degInSign < 25) {
          deity = 'Kubera';
          effectiveIdx = 3;
        } else {
          deity = 'Varuna';
          effectiveIdx = 4;
        }
      } else {
        if (degInSign < 5) {
          deity = 'Varuna';
          effectiveIdx = 0;
        } else if (degInSign < 10) {
          deity = 'Kubera';
          effectiveIdx = 1;
        } else if (degInSign < 18) {
          deity = 'Indra';
          effectiveIdx = 2;
        } else if (degInSign < 25) {
          deity = 'Vayu';
          effectiveIdx = 3;
        } else {
          deity = 'Agni';
          effectiveIdx = 4;
        }
      }
      break;
    }

    case 'D40': {
      effectiveIdx = part % 12;
      deity = D40_DEITIES[effectiveIdx];
      break;
    }

    case 'D45': {
      effectiveIdx = part % 3;
      const cycle =
        modality === 0
          ? D45_MOVABLE_DEITIES
          : modality === 1
            ? D45_FIXED_DEITIES
            : D45_DUAL_DEITIES;
      deity = cycle[effectiveIdx];
      break;
    }

    case 'D60': {
      evenReversed = !isOddSign;
      effectiveIdx = isOddSign ? part : 59 - part;
      const entry = BPHS_SHASHTIAMSHA_DEITIES[effectiveIdx];
      deity = entry.name;
      nature = entry.nature;
      break;
    }
  }

  return {
    vargaId,
    deity,
    signIndex: v.signIndex,
    signName: signMeta.en,
    signAbbr: signMeta.abbr,
    partNumber: part + 1,
    effectiveDeityIndex: effectiveIdx + 1,
    evenReversed,
    nature,
  };
}

export function computeVargaDeitiesTable(
  chart: ChartCalculationResult
): VargaDeityBodyRow[] {
  const bodies: Array<{
    bodyId: 'Lagna' | PlanetId;
    abbr: string;
    label: string;
    longitude: number;
    signIndex: number;
  }> = [
    {
      bodyId: 'Lagna',
      abbr: 'Asc',
      label: 'Lagna',
      longitude: chart.ascendant.longitude,
      signIndex: chart.ascendant.signIndex,
    },
    ...chart.planets.map((p) => ({
      bodyId: p.id as 'Lagna' | PlanetId,
      abbr: PLANET_META[p.id].abbr,
      label: p.id,
      longitude: p.longitude,
      signIndex: p.signIndex,
    })),
  ];

  return bodies.map((b) => {
    const cells = {} as Record<DeityVargaId, VargaDeityCell>;
    for (const vId of DEITY_VARGA_IDS) {
      cells[vId] = computeVargaDeityCell(b.longitude, vId);
    }
    const rashiMeta = RASHI_NAMES[b.signIndex];
    return {
      bodyId: b.bodyId,
      abbr: b.abbr,
      label: b.label,
      d1SignName: rashiMeta.en,
      d1SignAbbr: rashiMeta.abbr,
      isOddD1Sign: b.signIndex % 2 === 0,
      cells,
    };
  });
}

// ============================================================================
// 2. INTRA-VARGA PLANETARY LONGITUDES (Extras → Planetary longitudes in division)
// ============================================================================

const EVEN_REVERSED_SHODASHAVARGAS = new Set<number>([
  2, 7, 9, 10, 16, 20, 24, 27, 30, 60,
]);
const FORWARD_ONLY_SHODASHAVARGAS = new Set<number>([1, 3, 4, 12, 40, 45]);

export interface IntraVargaLongitudeRow {
  bodyId: 'Lagna' | PlanetId;
  abbr: string;
  label: string;
  isRetrograde: boolean;
  natalSignAbbr: string;
  natalDegInSign: number;
  isEvenSignReversed: boolean;
  partNumber: number; // 1..D
  division: number;
  vargaSignIndex: number;
  vargaSignName: string;
  vargaSignAbbr: string;
  intraVargaDegInSign: number; // 0.0 .. 29.999999
  intraVargaLon360: number; // 0.0 .. 359.999999
  nakshatraName: string;
  nakshatraLord: PlanetId;
  pada: number;
  deityCell: VargaDeityCell | null;
}

export function computeIntraVargaLongitudes(
  chart: ChartCalculationResult,
  division: number
): IntraVargaLongitudeRow[] {
  const D = Math.max(1, Math.min(60, Math.round(division)));
  const deityVargaId = DEITY_VARGA_BY_DIVISION[D] ?? null;

  const bodies: Array<{
    bodyId: 'Lagna' | PlanetId;
    abbr: string;
    label: string;
    longitude: number;
    signIndex: number;
    degreeInSign: number;
    isRetrograde: boolean;
  }> = [
    {
      bodyId: 'Lagna',
      abbr: 'Asc',
      label: 'Lagna',
      longitude: chart.ascendant.longitude,
      signIndex: chart.ascendant.signIndex,
      degreeInSign: chart.ascendant.degreeInSign,
      isRetrograde: false,
    },
    ...chart.planets.map((p) => ({
      bodyId: p.id as 'Lagna' | PlanetId,
      abbr: PLANET_META[p.id].abbr,
      label: p.id,
      longitude: p.longitude,
      signIndex: p.signIndex,
      degreeInSign: p.degreeInSign,
      isRetrograde: p.isRetrograde,
    })),
  ];

  return bodies.map((b) => {
    const pos = computeDivisionalPosition(b.longitude, D);
    const isEvenSign = b.signIndex % 2 === 1;
    const isEvenSignReversed =
      isEvenSign &&
      (EVEN_REVERSED_SHODASHAVARGAS.has(D) || !FORWARD_ONLY_SHODASHAVARGAS.has(D));

    const nak = getNakshatraInfo(pos.vargaLon);
    const signMeta = RASHI_NAMES[pos.vargaSign];

    return {
      bodyId: b.bodyId,
      abbr: b.abbr,
      label: b.label,
      isRetrograde: b.isRetrograde,
      natalSignAbbr: RASHI_NAMES[b.signIndex].abbr,
      natalDegInSign: b.degreeInSign,
      isEvenSignReversed,
      partNumber: pos.partIndex + 1,
      division: D,
      vargaSignIndex: pos.vargaSign,
      vargaSignName: signMeta.en,
      vargaSignAbbr: signMeta.abbr,
      intraVargaDegInSign: pos.vargaDegInSign,
      intraVargaLon360: pos.vargaLon,
      nakshatraName: nak.nakshatraName,
      nakshatraLord: nak.nakshatraLord,
      pada: nak.pada,
      deityCell: deityVargaId ? computeVargaDeityCell(b.longitude, deityVargaId) : null,
    };
  });
}

// ============================================================================
// 3. DETAILED 12 BHAVA ARUDHA POSITIONS (Show → Arudha positions)
// ============================================================================

const ARUDHA_LABELS: ReadonlyArray<{ code: string; name: string }> = [
  { code: 'AL', name: 'Arudha Lagna (A1)' },
  { code: 'A2', name: 'Dhana Pada' },
  { code: 'A3', name: 'Vikrama Pada' },
  { code: 'A4', name: 'Matri / Sukha Pada' },
  { code: 'A5', name: 'Mantra / Putra Pada' },
  { code: 'A6', name: 'Roga / Shatru Pada' },
  { code: 'A7', name: 'Dara Pada' },
  { code: 'A8', name: 'Mrityu Pada' },
  { code: 'A9', name: 'Bhagya Pada' },
  { code: 'A10', name: 'Rajya / Karma Pada' },
  { code: 'A11', name: 'Labha Pada' },
  { code: 'UL', name: 'Upapada Lagna (A12)' },
];

export interface DetailedArudhaRow {
  house: number; // 1..12
  code: string; // AL, A2..A11, UL
  name: string;
  isPrimaryPada: boolean; // AL or UL
  houseSignIndex: number;
  houseSignName: string;
  houseSignAbbr: string;
  lord: PlanetId;
  lordSignIndex: number;
  lordSignName: string;
  lordSignAbbr: string;
  lordHouseFromLagna: number;
  distanceSteps: number; // 0..11 signs from house to lord
  arudhaSignIndex: number;
  arudhaSignName: string;
  arudhaSignAbbr: string;
  arudhaHouseFromLagna: number;
  exceptionApplied: boolean;
  exceptionNote: string;
  occupants: Array<{
    id: PlanetId;
    abbr: string;
    isRetrograde: boolean;
  }>;
}

function pickStrongerDualLord(
  signIndex: number,
  primary: ClassicalPlanetId,
  coLord: 'Rahu' | 'Ketu',
  planets: PlanetPosition[]
): PlanetId {
  const p1 = planets.find((p) => p.id === primary)!;
  const p2 = planets.find((p) => p.id === coLord)!;

  const p1InOwn = p1.signIndex === signIndex;
  const p2InOwn = p2.signIndex === signIndex;
  if (p1InOwn && !p2InOwn) return coLord;
  if (p2InOwn && !p1InOwn) return primary;

  const count1 = planets.filter((p) => p.signIndex === p1.signIndex).length;
  const count2 = planets.filter((p) => p.signIndex === p2.signIndex).length;
  if (count1 !== count2) return count1 > count2 ? primary : coLord;

  return p1.degreeInSign >= p2.degreeInSign ? primary : coLord;
}

export function computeDetailedArudhaPositions(
  chart: ChartCalculationResult
): DetailedArudhaRow[] {
  const ascSign = chart.ascendant.signIndex;
  const rows: DetailedArudhaRow[] = [];

  for (let h = 1; h <= 12; h++) {
    const houseSignIndex = (ascSign + h - 1) % 12;
    let lord: PlanetId = RASHI_LORDS[houseSignIndex];
    if (houseSignIndex === 10) {
      lord = pickStrongerDualLord(10, 'Saturn', 'Rahu', chart.planets);
    } else if (houseSignIndex === 7) {
      lord = pickStrongerDualLord(7, 'Mars', 'Ketu', chart.planets);
    }

    const lordPlanet = chart.planets.find((p) => p.id === lord)!;
    const lordSignIndex = lordPlanet.signIndex;
    const lordHouseFromLagna = ((lordSignIndex - ascSign + 12) % 12) + 1;

    const distanceSteps = (lordSignIndex - houseSignIndex + 12) % 12;
    const rawArudhaSign = (lordSignIndex + distanceSteps) % 12;

    // Classical BPHS 1st/7th house exception: shift to 10th from landing sign (+9)
    const isSame = rawArudhaSign === houseSignIndex;
    const isSeventh = rawArudhaSign === (houseSignIndex + 6) % 12;
    const exceptionApplied = isSame || isSeventh;
    const arudhaSignIndex = exceptionApplied
      ? (rawArudhaSign + 9) % 12
      : rawArudhaSign;
    const arudhaHouseFromLagna = ((arudhaSignIndex - ascSign + 12) % 12) + 1;

    const occupants = chart.planets
      .filter((p) => p.signIndex === arudhaSignIndex)
      .map((p) => ({
        id: p.id,
        abbr: p.abbr,
        isRetrograde: p.isRetrograde,
      }));

    const meta = ARUDHA_LABELS[h - 1];
    rows.push({
      house: h,
      code: meta.code,
      name: meta.name,
      isPrimaryPada: h === 1 || h === 12,
      houseSignIndex,
      houseSignName: RASHI_NAMES[houseSignIndex].en,
      houseSignAbbr: RASHI_NAMES[houseSignIndex].abbr,
      lord,
      lordSignIndex,
      lordSignName: RASHI_NAMES[lordSignIndex].en,
      lordSignAbbr: RASHI_NAMES[lordSignIndex].abbr,
      lordHouseFromLagna,
      distanceSteps,
      arudhaSignIndex,
      arudhaSignName: RASHI_NAMES[arudhaSignIndex].en,
      arudhaSignAbbr: RASHI_NAMES[arudhaSignIndex].abbr,
      arudhaHouseFromLagna,
      exceptionApplied,
      exceptionNote: exceptionApplied
        ? `1st/7th exception: raw ${RASHI_NAMES[rawArudhaSign].en} shifted to 10th (${RASHI_NAMES[arudhaSignIndex].en})`
        : `${distanceSteps + 1} signs from H${h} (${RASHI_NAMES[houseSignIndex].abbr}) to ${lord} (${RASHI_NAMES[lordSignIndex].abbr}), projected equally`,
      occupants,
    });
  }

  return rows;
}

// ============================================================================
// 4. GRAHA RASHMI — EXACT PHALIT.EXE RASHMI TABLE (Show → Rays)
// ============================================================================

export interface GrahaRashmiRow {
  planetId: ClassicalPlanetId;
  abbr: string;
  signName: string;
  degreeInSign: number;
  /** Ishta Phala (max 60 Virupas) from Shadbala */
  ishta: number;
  /** Kashta = 60 - Ishta (max 60) */
  kashta: number;
  /** Shubharashmi scaled × 7.5 (max 60 Virupas = (uRay + cRay) / 2) */
  shubharashmi: number;
  /** Raw Shubharashmi in 0..8 rays (shubharashmi / 7.5) */
  shubharashmiRays: number;
  /** Uchchabala (max 60 Virupas) */
  uchchabala: number;
  /** Rashmiphal-Sanskaar multiplier (3, 2, 1.5, 1.33, 1.2, 1, 0.5, 0.4, or 0 if combust except Me/Ve) */
  sanskaara: number;
  /** Sanskrit dignity/sanskaara label */
  sanskaaraLabel: string;
  /** Rashmiphala = Uchchabala × Sanskaara */
  rashmiphala: number;
  isCombust: boolean;
  /** True when Mercury or Venus is combust and exempt from zeroing */
  isCombustExempt: boolean;
}

export interface GrahaRashmiResult {
  rows: GrahaRashmiRow[];
  totalIshta: number;
  totalKashta: number;
  totalShubharashmi: number;
  totalUchchabala: number;
  totalRashmiphala: number;
}

function resolveRashmiSanskaara(
  pid: ClassicalPlanetId,
  uch: UchchadiInfo
): { multiplier: number; label: string; isCombustExempt: boolean } {
  const isCombust = Boolean(uch?.isCombust);
  const isMeOrVe = pid === 'Mercury' || pid === 'Venus';

  // Phalit.exe rule: 0 for combust planets EXCEPT Mercury and Venus
  if (isCombust && !isMeOrVe) {
    return {
      multiplier: 0,
      label: 'Asta (×0)',
      isCombustExempt: false,
    };
  }

  let multiplier = 1;
  let label = 'Sama';

  switch (uch.baseCode) {
    case 9:
      multiplier = 3;
      label = 'Uchcha';
      break;
    case 8:
      multiplier = 2;
      label = 'Mooltrikona';
      break;
    case 7:
      multiplier = 1.5;
      label = 'Svagrihi';
      break;
    case 6:
      multiplier = 1.33;
      label = 'Adhimitra';
      break;
    case 5:
      multiplier = 1.2;
      label = 'Mitra';
      break;
    case 4:
      multiplier = 1;
      label = 'Sama';
      break;
    case 3:
      multiplier = 0.5;
      label = 'Shatru';
      break;
    case 2:
      multiplier = 0.4;
      label = 'Adhishatru';
      break;
    case 1:
    default: {
      // Debilitated sign: derive from Panchadha Maitri with sign lord
      switch (uch.friendshipWithLord) {
        case 'Adhimitra':
          multiplier = 1.33;
          label = 'Adhimitra';
          break;
        case 'Mitra':
          multiplier = 1.2;
          label = 'Mitra';
          break;
        case 'Sama':
          multiplier = 1;
          label = 'Sama';
          break;
        case 'Shatru':
          multiplier = 0.5;
          label = 'Shatru';
          break;
        case 'Adhishatru':
        default:
          multiplier = 0.4;
          label = 'Adhishatru';
          break;
      }
      break;
    }
  }

  return {
    multiplier,
    label,
    isCombustExempt: isCombust && isMeOrVe,
  };
}

export function computeGrahaRashmi(
  chart: ChartCalculationResult,
  uchchadiMap?: Record<PlanetId, UchchadiInfo>
): GrahaRashmiResult {
  const uchMap = uchchadiMap ?? computeUchchadiMap(chart.planets);
  const bala = computeBalaAnalysis(chart);
  const balaById = Object.fromEntries(
    bala.planets.map((b) => [b.planetId, b])
  ) as Record<ClassicalPlanetId, (typeof bala.planets)[number]>;

  const rows: GrahaRashmiRow[] = [];
  let totalIshta = 0;
  let totalKashta = 0;
  let totalShubharashmi = 0;
  let totalUchchabala = 0;
  let totalRashmiphala = 0;

  for (const pid of CLASSICAL_SEVEN_IDS) {
    const p = chart.planets.find((pl) => pl.id === pid)!;
    const uch = uchMap[pid];
    const b = balaById[pid];

    const uchchabala = Math.max(0, Math.min(60, b.sthana.uchcha));
    const cRay = Math.max(
      0,
      Math.min(60, pid === 'Sun' ? b.kala.ayanaBase : b.cheshtaRaw)
    );
    const ishta = Math.max(0, Math.min(60, b.ishtaPhala));
    const kashta = Math.max(0, 60 - ishta);

    // Classical BPHS Shubharashmi (0..8) = (uRay/7.5 + cRay/7.5) / 2; scaled × 7.5 (max 60) = (uRay + cRay) / 2
    const shubharashmi = (uchchabala + cRay) / 2;
    const shubharashmiRays = shubharashmi / 7.5;

    const { multiplier: sanskaara, label: sanskaaraLabel, isCombustExempt } =
      resolveRashmiSanskaara(pid, uch);
    const rashmiphala = uchchabala * sanskaara;

    totalIshta += ishta;
    totalKashta += kashta;
    totalShubharashmi += shubharashmi;
    totalUchchabala += uchchabala;
    totalRashmiphala += rashmiphala;

    rows.push({
      planetId: pid,
      abbr: p.abbr,
      signName: p.signName,
      degreeInSign: p.degreeInSign,
      ishta,
      kashta,
      shubharashmi,
      shubharashmiRays,
      uchchabala,
      sanskaara,
      sanskaaraLabel,
      rashmiphala,
      isCombust: Boolean(uch?.isCombust),
      isCombustExempt,
    });
  }

  return {
    rows,
    totalIshta,
    totalKashta,
    totalShubharashmi,
    totalUchchabala,
    totalRashmiphala,
  };
}

// ============================================================================
// 5. VARGOTTAMA DETECTOR & MULTI-VARGA DIGNITY (Show → Vargottama)
// ============================================================================

const DASHAVARGA_DIVISIONS: ReadonlyArray<number> = [1, 2, 3, 7, 9, 10, 12, 16, 30, 60];

const DASHAVARGA_AMSHA_TITLES: ReadonlyArray<string> = [
  '—', // 0
  '—', // 1
  'Parijatamsha', // 2
  'Uttamamsha', // 3
  'Gopuramsha', // 4
  'Simhasanamsha', // 5
  'Paravatamsha', // 6
  'Devalokamsha', // 7
  'Brahmalokamsha', // 8
  'Airavatamsha', // 9
  'Sridhamamsha', // 10
];

const SHODASHAVARGA_AMSHA_TITLES: ReadonlyArray<string> = [
  '—', // 0
  '—', // 1
  'Bhedakamsha', // 2
  'Kusumamsha', // 3
  'Nagapushpamsha', // 4
  'Kandukamsha', // 5
  'Keralamsha', // 6
  'Kalpavrikshamsha', // 7
  'Chandanavanamsha', // 8
  'Purnachandramsha', // 9
  'Uchchaishravasamsha', // 10
  'Dhanvantaryamsha', // 11
  'Suryakantamsha', // 12
  'Vidrumamsha', // 13
  'Shakrasimhasanamsha', // 14
  'Golokamsha', // 15
  'Shri Vallabhamsha', // 16
];

export interface VargottamaBodyRow {
  bodyId: 'Lagna' | PlanetId;
  abbr: string;
  label: string;
  d1SignIndex: number;
  d1SignName: string;
  d1SignAbbr: string;
  d9SignIndex: number;
  d9SignName: string;
  d9SignAbbr: string;
  isVargottama: boolean; // D1 sign === Ancient D9 sign
  shodashaD1Repeats: number; // Count of 16 Shodashavargas matching D1 sign
  shodashaRepeatCodes: string[]; // e.g. ['D1', 'D3', 'D9', 'D12']
  all60D1Repeats: number; // Count out of D1..D60 matching D1 sign
  dashavargaDignityCount: number | null; // Own/Moolatrikona/Exalted in 10 Vargas (null for Lagna)
  dashavargaTitle: string; // Parijatamsha..Sridhamamsha
  shodashaDignityCount: number | null; // Own/Moolatrikona/Exalted in 16 Vargas (null for Lagna)
  shodashaTitle: string; // Bhedakamsha..Shri Vallabhamsha
}

export interface VargottamaReport {
  rows: VargottamaBodyRow[];
  vargottamaBodies: VargottamaBodyRow[];
  vargottamaByBody: Record<'Lagna' | PlanetId, boolean>;
}

export function computeVargottamaReport(
  chart: ChartCalculationResult
): VargottamaReport {
  // Precompute Varga sign maps for the 16 Shodashavargas so Uchchadi dignity is exact
  const vargaSignMaps: Record<number, Record<PlanetId, number>> = {};
  const vargaDegMaps: Record<number, Record<PlanetId, number>> = {};

  for (const d of SHODASHAVARGA_DIVISIONS) {
    const sMap = {} as Record<PlanetId, number>;
    const dMap = {} as Record<PlanetId, number>;
    for (const p of chart.planets) {
      const pos = computeDivisionalPosition(p.longitude, d);
      sMap[p.id] = pos.vargaSign;
      dMap[p.id] = pos.vargaDegInSign;
    }
    vargaSignMaps[d] = sMap;
    vargaDegMaps[d] = dMap;
  }

  const bodies: Array<{
    bodyId: 'Lagna' | PlanetId;
    abbr: string;
    label: string;
    longitude: number;
    d1SignIndex: number;
  }> = [
    {
      bodyId: 'Lagna',
      abbr: 'Asc',
      label: 'Lagna',
      longitude: chart.ascendant.longitude,
      d1SignIndex: chart.ascendant.signIndex,
    },
    ...chart.planets.map((p) => ({
      bodyId: p.id as 'Lagna' | PlanetId,
      abbr: PLANET_META[p.id].abbr,
      label: p.id,
      longitude: p.longitude,
      d1SignIndex: p.signIndex,
    })),
  ];

  const rows: VargottamaBodyRow[] = [];
  const vargottamaByBody = {} as Record<'Lagna' | PlanetId, boolean>;

  for (const b of bodies) {
    const d9Pos = computeDivisionalPosition(b.longitude, 9);
    const isVargottama = b.d1SignIndex === d9Pos.vargaSign;
    vargottamaByBody[b.bodyId] = isVargottama;

    const shodashaRepeatCodes: string[] = [];
    for (const d of SHODASHAVARGA_DIVISIONS) {
      const pos = computeDivisionalPosition(b.longitude, d);
      if (pos.vargaSign === b.d1SignIndex) {
        shodashaRepeatCodes.push(`D${d}`);
      }
    }

    let all60D1Repeats = 0;
    for (let d = 1; d <= 60; d++) {
      const pos = computeDivisionalPosition(b.longitude, d);
      if (pos.vargaSign === b.d1SignIndex) {
        all60D1Repeats += 1;
      }
    }

    let dashavargaDignityCount: number | null = null;
    let shodashaDignityCount: number | null = null;
    let dashavargaTitle = '—';
    let shodashaTitle = '—';

    if (b.bodyId !== 'Lagna') {
      let d10Count = 0;
      let d16Count = 0;
      for (const d of SHODASHAVARGA_DIVISIONS) {
        const uch = computeVargaUchchadi(
          b.bodyId,
          vargaSignMaps[d][b.bodyId],
          vargaDegMaps[d][b.bodyId],
          vargaSignMaps[d]
        );
        // Own Sign (7), Moolatrikona (8), or Exalted (9)
        if (uch.code >= 7) {
          d16Count += 1;
          if (DASHAVARGA_DIVISIONS.includes(d)) {
            d10Count += 1;
          }
        }
      }
      dashavargaDignityCount = d10Count;
      shodashaDignityCount = d16Count;
      dashavargaTitle =
        DASHAVARGA_AMSHA_TITLES[Math.min(10, d10Count)] ?? '—';
      shodashaTitle =
        SHODASHAVARGA_AMSHA_TITLES[Math.min(16, d16Count)] ?? '—';
    }

    rows.push({
      bodyId: b.bodyId,
      abbr: b.abbr,
      label: b.label,
      d1SignIndex: b.d1SignIndex,
      d1SignName: RASHI_NAMES[b.d1SignIndex].en,
      d1SignAbbr: RASHI_NAMES[b.d1SignIndex].abbr,
      d9SignIndex: d9Pos.vargaSign,
      d9SignName: RASHI_NAMES[d9Pos.vargaSign].en,
      d9SignAbbr: RASHI_NAMES[d9Pos.vargaSign].abbr,
      isVargottama,
      shodashaD1Repeats: shodashaRepeatCodes.length,
      shodashaRepeatCodes,
      all60D1Repeats,
      dashavargaDignityCount,
      dashavargaTitle,
      shodashaDignityCount,
      shodashaTitle,
    });
  }

  return {
    rows,
    vargottamaBodies: rows.filter((r) => r.isVargottama),
    vargottamaByBody,
  };
}

// ============================================================================
// 6. KHARA DREKKANA (22ND DREKKANA) & 64TH NAVAMSHA (Vimshottari Header)
// ============================================================================

export interface SensitiveVargaPoint {
  reference: 'Lagna' | 'Moon';
  refSignName: string;
  refVargaSignName: string;
  targetSignIndex: number;
  targetSignName: string;
  targetSignAbbr: string;
  lord: ClassicalPlanetId;
  detail: string;
}

export interface Khara64thReference {
  kharaDrekkanaFromLagna: SensitiveVargaPoint;
  kharaDrekkanaFromMoon: SensitiveVargaPoint;
  navamsha64FromMoon: SensitiveVargaPoint;
  navamsha64FromLagna: SensitiveVargaPoint;
}

function buildKharaDrekkana(
  reference: 'Lagna' | 'Moon',
  longitude: number
): SensitiveVargaPoint {
  const norm = normalize360(longitude);
  const refSign = Math.floor(norm / 30) % 12;
  const refD3 = computeVargaSign(norm, 'D3');
  // 22nd Drekkana = +21 Drekkanas = +210° (8th sign, same Drekkana part -> 8th sign from D3)
  const kharaD3 = computeVargaSign(normalize360(norm + 210), 'D3');
  const lord = RASHI_LORDS[kharaD3.signIndex];
  const eighthSign = (refSign + 7) % 12;

  return {
    reference,
    refSignName: RASHI_NAMES[refSign].en,
    refVargaSignName: RASHI_NAMES[refD3.signIndex].en,
    targetSignIndex: kharaD3.signIndex,
    targetSignName: RASHI_NAMES[kharaD3.signIndex].en,
    targetSignAbbr: RASHI_NAMES[kharaD3.signIndex].abbr,
    lord,
    detail: `22nd Drekkana (${refD3.partIndex + 1}st/nd/rd decan of ${RASHI_NAMES[eighthSign].en}) → D3 ${RASHI_NAMES[kharaD3.signIndex].en} (Lord: ${lord})`,
  };
}

function build64thNavamsha(
  reference: 'Lagna' | 'Moon',
  longitude: number
): SensitiveVargaPoint {
  const norm = normalize360(longitude);
  const refSign = Math.floor(norm / 30) % 12;
  // Strictly uses locked Ancient D9 sign; 64th Navamsha = 4th sign from Ancient D9 (+3)
  const refD9 = computeVargaSign(norm, 'D9');
  const targetSignIndex = (refD9.signIndex + 3) % 12;
  const lord = RASHI_LORDS[targetSignIndex];

  return {
    reference,
    refSignName: RASHI_NAMES[refSign].en,
    refVargaSignName: RASHI_NAMES[refD9.signIndex].en,
    targetSignIndex,
    targetSignName: RASHI_NAMES[targetSignIndex].en,
    targetSignAbbr: RASHI_NAMES[targetSignIndex].abbr,
    lord,
    detail: `4th from ${reference}'s Ancient D9 (${RASHI_NAMES[refD9.signIndex].en}) → ${RASHI_NAMES[targetSignIndex].en} (Lord: ${lord})`,
  };
}

export function computeKharaAnd64thNavamsha(
  chart: ChartCalculationResult
): Khara64thReference {
  const moon = chart.planets.find((p) => p.id === 'Moon')!;
  return {
    kharaDrekkanaFromLagna: buildKharaDrekkana('Lagna', chart.ascendant.longitude),
    kharaDrekkanaFromMoon: buildKharaDrekkana('Moon', moon.longitude),
    navamsha64FromMoon: build64thNavamsha('Moon', moon.longitude),
    navamsha64FromLagna: build64thNavamsha('Lagna', chart.ascendant.longitude),
  };
}

// ============================================================================
// 7. JUPITER YEAR / BARHASPATYA SAMVATSARA (Extras → Jupiter year)
// ============================================================================

/**
 * Classical 60-Year Jovian Samvatsara Cycle (Prabhava #1 through Akshaya #60).
 * Per Surya Siddhanta Ch. 1 v. 55, reckoning begins from Vijaya (#27) at Kaliyuga epoch.
 */
export const SAMVATSARA_NAMES_60: ReadonlyArray<string> = [
  'Prabhava',
  'Vibhava',
  'Shukla',
  'Pramoda',
  'Prajapati',
  'Angira',
  'Shrimukha',
  'Bhava',
  'Yuva',
  'Dhatri',
  'Ishvara',
  'Bahudhanya',
  'Pramathi',
  'Vikrama',
  'Vrisha',
  'Chitrabhanu',
  'Subhanu',
  'Tarana',
  'Parthiva',
  'Vyaya',
  'Sarvajit',
  'Sarvadhari',
  'Virodhi',
  'Vikriti',
  'Khara',
  'Nandana',
  'Vijaya',
  'Jaya',
  'Manmatha',
  'Durmukha',
  'Hemalamba',
  'Vilamba',
  'Vikari',
  'Sharvari',
  'Plava',
  'Shubhakrit',
  'Shobhana',
  'Krodhi',
  'Vishvavasu',
  'Parabhava',
  'Plavanga',
  'Kilaka',
  'Saumya',
  'Sadharana',
  'Virodhakrit',
  'Paridhavi',
  'Pramadicha',
  'Ananda',
  'Rakshasa',
  'Nala',
  'Pingala',
  'Kalayukta',
  'Siddharthi',
  'Raudra',
  'Durmati',
  'Dundubhi',
  'Rudhirodgari',
  'Raktaksha',
  'Krodhana',
  'Akshaya',
];

export interface BarhaspatyaSamvatsaraInfo {
  number: number; // 1..60 (Prabhava=1 .. Akshaya=60)
  name: string;
  kaliJovianYearRunning: number; // 1-indexed Jovian year since Kaliyuga epoch
  meanJupiterRevolutions: number;
  meanJupiterSignIndex: number; // 0..11
  meanJupiterSignName: string;
  progressInSignPct: number; // 0..100%
  summary: string;
}

/**
 * Compute Surya Siddhanta 60-Year Barhaspatya (Jovian) Samvatsara from Ahargana
 * via Surya Siddhanta Ch. 1 v. 55:
 *   "dvādaśaghnā guroryātā bhagaṇā vartamānakaiḥ |
 *    rāśibhiḥ sahitāḥ śuddhāḥ ṣaṣṭyā syurvijayādayaḥ ||"
 *
 * Total Mean Jupiter signs traversed since Kaliyuga epoch = (Ahargana * JupRevs / MahayugaDays) * 12.
 * Counting current running Jovian year from Vijaya (#27, 0-indexed 26) mod 60.
 */
export function computeBarhaspatyaSamvatsara(
  ahargana: number,
  jupiterBhaganaBija = 0
): BarhaspatyaSamvatsaraInfo {
  const jupBhaganas = CLASSICAL_BHAGANAS.jupiter + jupiterBhaganaBija;
  const meanJupiterRevolutions = (ahargana * jupBhaganas) / MAHAYUGA_CIVIL_DAYS;
  const totalSignsFloat = meanJupiterRevolutions * 12;
  const completedSigns = Math.floor(totalSignsFloat);
  const kaliJovianYearRunning = completedSigns + 1;
  const progressInSignPct = (totalSignsFloat - completedSigns) * 100;

  // Vijaya = #27 (index 26) at Kaliyuga Epoch (completedSigns = 0 -> 1st running Jovian year)
  const index0 = positiveMod(26 + completedSigns, 60);
  const number = index0 + 1;
  const name = SAMVATSARA_NAMES_60[index0];
  const meanJupiterSignIndex = positiveMod(completedSigns, 12);
  const meanJupiterSignName = RASHI_NAMES[meanJupiterSignIndex].en;

  return {
    number,
    name,
    kaliJovianYearRunning,
    meanJupiterRevolutions,
    meanJupiterSignIndex,
    meanJupiterSignName,
    progressInSignPct,
    summary: `${name} (#${number}/60 · Mean Guru in ${meanJupiterSignName})`,
  };
}

export function computeBarhaspatyaSamvatsaraAtJD(
  julianDayUT: number,
  config?: SuryaSiddhantaConfig
): BarhaspatyaSamvatsaraInfo {
  const ahargana = julianDayUT - KALIYUGA_EPOCH_JD_UT;
  return computeBarhaspatyaSamvatsara(
    ahargana,
    config?.bhaganaBija.jupiter ?? 0
  );
}
