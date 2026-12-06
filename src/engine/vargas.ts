/**
 * Complete Parashari Shodashvarga (16 Divisional Charts), Sripati Bhava Chalita view,
 * and Jaimini Chara Karakas (with BPHS 7-Karaka 1-arcminute tie-breaker).
 * Pure deterministic TypeScript module.
 */

import {
  ChartCalculationResult,
  PlanetId,
  PlanetPosition,
  RASHI_NAMES,
  normalize360,
} from './suryaSiddhanta';

export type VargaId =
  | 'D1'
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

export type ChartViewId = VargaId | 'BHAVA' | `D${number}` | 'KARAKAMSHA_D9' | 'KARAKAMSHA_D1';

export type VargaScheme = 'bphs' | 'sitaramjha';
export type D60StartMode = 'sign' | 'aries';

export interface VargaDefinition {
  id: VargaId;
  division: number;
  name: string;
  sanskrit: string;
  domain: string;
  isPrimary?: boolean;
}

export const VARGA_DEFINITIONS: ReadonlyArray<VargaDefinition> = [
  { id: 'D1', division: 1, name: 'Rashi', sanskrit: 'Janma Kundali', domain: 'Root Chart & General Life', isPrimary: true },
  { id: 'D2', division: 2, name: 'Hora', sanskrit: 'Hora', domain: 'Wealth & Sustenance' },
  { id: 'D3', division: 3, name: 'Drekkana', sanskrit: 'Drekkana', domain: 'Siblings, Courage & Effort' },
  { id: 'D4', division: 4, name: 'Chaturthamsha', sanskrit: 'Turyamsha', domain: 'Fortune, Property & Fixed Assets' },
  { id: 'D7', division: 7, name: 'Saptamsha', sanskrit: 'Saptamsha', domain: 'Progeny & Creative Legacy' },
  { id: 'D9', division: 9, name: 'Navamsha', sanskrit: 'Navamsha', domain: 'Dharma, Marriage & Fruit', isPrimary: true },
  { id: 'D10', division: 10, name: 'Dashamsha', sanskrit: 'Dashamsha', domain: 'Career, Status & Karma', isPrimary: true },
  { id: 'D12', division: 12, name: 'Dwadashamsha', sanskrit: 'Dwadashamsha', domain: 'Parents & Ancestral Lineage' },
  { id: 'D16', division: 16, name: 'Shodashamsha', sanskrit: 'Kalamsha', domain: 'Vehicles, Comforts & Happiness' },
  { id: 'D20', division: 20, name: 'Vimshamsha', sanskrit: 'Vimshamsha', domain: 'Spiritual Progress & Upasana' },
  { id: 'D24', division: 24, name: 'Chaturvimshamsha', sanskrit: 'Siddhamsha', domain: 'Learning, Scholarship & Vidya' },
  { id: 'D27', division: 27, name: 'Saptavimshamsha', sanskrit: 'Bhamsha', domain: 'Physical Strength & Vitality' },
  { id: 'D30', division: 30, name: 'Trimshamsha', sanskrit: 'Trimshamsha', domain: 'Misfortunes, Evils & Resilience' },
  { id: 'D40', division: 40, name: 'Khavedamsha', sanskrit: 'Chatvarimshamsha', domain: 'Auspicious & Maternal Karma' },
  { id: 'D45', division: 45, name: 'Akshavedamsha', sanskrit: 'Akshavedamsha', domain: 'Character & Paternal Karma' },
  { id: 'D60', division: 60, name: 'Shashtiamsha', sanskrit: 'Shashtiamsha', domain: 'Past Karma & Subtle Strength', isPrimary: true },
];

export const PRIMARY_VARGA_IDS: ReadonlyArray<VargaId> = ['D1', 'D9', 'D10', 'D60'];

export interface VargaPlanetPlacement {
  id: PlanetId;
  abbr: string;
  sanskritName: string;
  natalLongitude: number;
  natalDegreeInSign: number;
  signIndex: number; // 0-11 in this Varga (or house-aligned sign for Bhava Chalita)
  signName: string;
  houseNumber: number; // 1-12 relative to Varga Ascendant or Sripati Bhava
  vargaDegree: number; // Projected degree (0-30°) within the divisional sign
  isRetrograde: boolean;
  /** True when Bhava Chalita house differs from D1 Rashi house */
  shiftedFromRashi?: boolean;
}

export interface VargaChartData {
  viewId: ChartViewId;
  code: string;
  name: string;
  sanskrit: string;
  domain: string;
  isBhavaChalita: boolean;
  ascendantSignIndex: number;
  ascendantSignName: string;
  ascendantVargaDegree: number;
  ascendantNatalDegree: number;
  planets: VargaPlanetPlacement[];
  bySign: Record<number, VargaPlanetPlacement[]>;
  byHouse: Record<number, VargaPlanetPlacement[]>;
}

/**
 * Compute Shodashavarga divisional sign index (0=Aries .. 11=Pisces) and projected
 * degree inside the divisional sign.
 * Supports:
 * - `scheme = 'bphs'` (default): Exact Brihat Parashara Hora Shastra Ch. 6 rules
 * - `scheme = 'sitaramjha'`: Vinay Jha / Pt. Sitaram Jha `B04_ShodashVargaNew` rules
 * - `d60Start`: `'sign'` (from planet's own sign, default) or `'aries'` (`chkD60` from Aries)
 */
export function computeVargaSign(
  longitude: number,
  vargaId: VargaId,
  scheme: VargaScheme = 'bphs',
  d60Start: D60StartMode = 'sign'
): { signIndex: number; vargaDegree: number; partIndex: number } {
  const norm = normalize360(longitude);
  const rashi = Math.floor(norm / 30) % 12;
  const deg = norm % 30;
  const isOddSign = rashi % 2 === 0; // Aries=0 (1st, odd), Taurus=1 (2nd, even)
  const modality = rashi % 3; // 0 = Movable, 1 = Fixed, 2 = Dual
  const element = rashi % 4; // 0 = Fire, 1 = Earth, 2 = Air, 3 = Water

  // Sitaram Jha (B04_ShodashVargaNew) alternate rules for D2, D7, D9, D10, D16, D20, D24, D27, D60
  if (scheme === 'sitaramjha') {
    const harmonicOddForwardEvenReverse = (N: number) => {
      const scaled = (deg / 30) * N;
      const partIndex = Math.min(N - 1, Math.floor(scaled));
      if (isOddSign) {
        const val = ((norm * N) / 30) % 12;
        const signIndex = Math.floor(val) % 12;
        const vargaDegree = (val % 1) * 30;
        return { signIndex, vargaDegree, partIndex };
      }
      const fracInPart = Math.max(0, Math.min(0.999999, scaled - partIndex));
      const endSign = ((rashi + 1) * N - 1) % 12;
      const signIndex = ((endSign - partIndex) % 12 + 12) % 12;
      const rawDeg = 30 - fracInPart * 30;
      const vargaDegree = rawDeg >= 30 ? 29.999999 : Math.max(0, rawDeg);
      return { signIndex, vargaDegree, partIndex };
    };

    switch (vargaId) {
      case 'D2':
        return harmonicOddForwardEvenReverse(2);
      case 'D7':
        return harmonicOddForwardEvenReverse(7);
      case 'D9':
        return harmonicOddForwardEvenReverse(9);
      case 'D20':
        return harmonicOddForwardEvenReverse(20);
      case 'D27':
        return harmonicOddForwardEvenReverse(27);

      case 'D10': {
        // Sitaram Jha D10: odd signs forward from natal sign; even signs backward from 9th sign
        const span = 3.0;
        const scaled = deg / span;
        const part = Math.min(9, Math.floor(scaled));
        if (isOddSign) {
          return {
            signIndex: (rashi + part) % 12,
            vargaDegree: (deg - part * span) * 10,
            partIndex: part,
          };
        }
        const fracInPart = Math.max(0, Math.min(0.999999, scaled - part));
        const rawDeg = 30 - fracInPart * 30;
        return {
          signIndex: ((rashi + 8 - part) % 12 + 12) % 12,
          vargaDegree: rawDeg >= 30 ? 29.999999 : Math.max(0, rawDeg),
          partIndex: part,
        };
      }

      case 'D16': {
        // Sitaram Jha D16: odd signs continuous harmonic; even signs reversed within block
        // with sign-group shift (-4 Taurus/Scorpio, +4 Virgo/Pisces, 0 Cancer/Capricorn)
        const scaled = (deg / 30) * 16;
        const part = Math.min(15, Math.floor(scaled));
        if (isOddSign) {
          const val = ((norm * 16) / 30) % 12;
          return {
            signIndex: Math.floor(val) % 12,
            vargaDegree: (val % 1) * 30,
            partIndex: part,
          };
        }
        const fracInPart = Math.max(0, Math.min(0.999999, scaled - part));
        const endSign = ((rashi + 1) * 16 - 1) % 12;
        const shift =
          rashi === 1 || rashi === 7
            ? -4
            : rashi === 5 || rashi === 11
              ? 4
              : 0;
        const signIndex = ((endSign - part + shift) % 12 + 12) % 12;
        const rawDeg = 30 - fracInPart * 30;
        return {
          signIndex,
          vargaDegree: rawDeg >= 30 ? 29.999999 : Math.max(0, rawDeg),
          partIndex: part,
        };
      }

      case 'D24': {
        // Sitaram Jha D24: odd signs forward from Leo (4); even signs backward from Cancer (3)
        const span = 1.25;
        const scaled = deg / span;
        const part = Math.min(23, Math.floor(scaled));
        if (isOddSign) {
          return {
            signIndex: (4 + part) % 12,
            vargaDegree: (deg - part * span) * 24,
            partIndex: part,
          };
        }
        const fracInPart = Math.max(0, Math.min(0.999999, scaled - part));
        const rawDeg = 30 - fracInPart * 30;
        return {
          signIndex: ((3 - part) % 12 + 12) % 12,
          vargaDegree: rawDeg >= 30 ? 29.999999 : Math.max(0, rawDeg),
          partIndex: part,
        };
      }

      case 'D60': {
        // Sitaram Jha D60: odd signs (base + deg * 2) % 12; even signs (base + (30 - deg) * 2) % 12
        const base = d60Start === 'aries' ? 0 : rashi;
        const rawVal = isOddSign ? base + deg * 2 : base + (30 - deg) * 2;
        const val = ((rawVal % 12) + 12) % 12;
        const signIndex = Math.floor(val) % 12;
        const vargaDegree = (val % 1) * 30;
        const part = Math.min(59, Math.floor(deg / 0.5));
        return { signIndex, vargaDegree, partIndex: part };
      }

      default:
        // D1, D3, D4, D12, D30, D40, D45 are identical to BPHS
        break;
    }
  }

  switch (vargaId) {
    case 'D1': {
      return { signIndex: rashi, vargaDegree: deg, partIndex: 0 };
    }

    case 'D2': {
      // Parashari Hora: Odd 0-15 Leo(4), 15-30 Cancer(3); Even 0-15 Cancer(3), 15-30 Leo(4)
      const part = deg < 15 ? 0 : 1;
      const signIndex = isOddSign ? (part === 0 ? 4 : 3) : part === 0 ? 3 : 4;
      const vargaDegree = (deg % 15) * 2;
      return { signIndex, vargaDegree, partIndex: part };
    }

    case 'D3': {
      // Parashari Drekkana: 1st, 5th, 9th
      const part = Math.min(2, Math.floor(deg / 10));
      const signIndex = (rashi + part * 4) % 12;
      const vargaDegree = (deg % 10) * 3;
      return { signIndex, vargaDegree, partIndex: part };
    }

    case 'D4': {
      // Parashari Chaturthamsha: 1st, 4th, 7th, 10th from sign
      const span = 7.5;
      const part = Math.min(3, Math.floor(deg / span));
      const signIndex = (rashi + part * 3) % 12;
      const vargaDegree = (deg - part * span) * 4;
      return { signIndex, vargaDegree, partIndex: part };
    }

    case 'D7': {
      // Parashari Saptamsha: Odd from same sign, Even from 7th (+6)
      const span = 30 / 7;
      const part = Math.min(6, Math.floor(deg / span));
      const startSign = isOddSign ? rashi : (rashi + 6) % 12;
      const signIndex = (startSign + part) % 12;
      const vargaDegree = (deg - part * span) * 7;
      return { signIndex, vargaDegree, partIndex: part };
    }

    case 'D9': {
      // Parashari Navamsha: Movable same, Fixed 9th (+8), Dual 5th (+4)
      const span = 30 / 9;
      const part = Math.min(8, Math.floor(deg / span));
      const startSign =
        modality === 0 ? rashi : modality === 1 ? (rashi + 8) % 12 : (rashi + 4) % 12;
      const signIndex = (startSign + part) % 12;
      const vargaDegree = (deg - part * span) * 9;
      return { signIndex, vargaDegree, partIndex: part };
    }

    case 'D10': {
      // Parashari Dashamsha: Odd from same, Even from 9th (+8)
      const span = 3.0;
      const part = Math.min(9, Math.floor(deg / span));
      const startSign = isOddSign ? rashi : (rashi + 8) % 12;
      const signIndex = (startSign + part) % 12;
      const vargaDegree = (deg - part * span) * 10;
      return { signIndex, vargaDegree, partIndex: part };
    }

    case 'D12': {
      // Parashari Dwadashamsha: all signs start from same sign
      const span = 2.5;
      const part = Math.min(11, Math.floor(deg / span));
      const signIndex = (rashi + part) % 12;
      const vargaDegree = (deg - part * span) * 12;
      return { signIndex, vargaDegree, partIndex: part };
    }

    case 'D16': {
      // Parashari Shodashamsha: Movable -> Aries(0), Fixed -> Leo(4), Dual -> Sag(8)
      const span = 30 / 16;
      const part = Math.min(15, Math.floor(deg / span));
      const startSign = modality === 0 ? 0 : modality === 1 ? 4 : 8;
      const signIndex = (startSign + part) % 12;
      const vargaDegree = (deg - part * span) * 16;
      return { signIndex, vargaDegree, partIndex: part };
    }

    case 'D20': {
      // Parashari Vimshamsha: Movable -> Aries(0), Fixed -> Sag(8), Dual -> Leo(4)
      const span = 1.5;
      const part = Math.min(19, Math.floor(deg / span));
      const startSign = modality === 0 ? 0 : modality === 1 ? 8 : 4;
      const signIndex = (startSign + part) % 12;
      const vargaDegree = (deg - part * span) * 20;
      return { signIndex, vargaDegree, partIndex: part };
    }

    case 'D24': {
      // Parashari Chaturvimshamsha (Siddhamsha): Odd -> Leo(4), Even -> Cancer(3)
      const span = 1.25;
      const part = Math.min(23, Math.floor(deg / span));
      const startSign = isOddSign ? 4 : 3;
      const signIndex = (startSign + part) % 12;
      const vargaDegree = (deg - part * span) * 24;
      return { signIndex, vargaDegree, partIndex: part };
    }

    case 'D27': {
      // Parashari Saptavimshamsha (Bhamsha): Fire->Ar(0), Earth->Cn(3), Air->Li(6), Water->Cp(9)
      const span = 30 / 27;
      const part = Math.min(26, Math.floor(deg / span));
      const startSign = element * 3;
      const signIndex = (startSign + part) % 12;
      const vargaDegree = (deg - part * span) * 27;
      return { signIndex, vargaDegree, partIndex: part };
    }

    case 'D30': {
      // Parashari Trimshamsha (Unequal planetary domains)
      if (isOddSign) {
        if (deg < 5) return { signIndex: 0, vargaDegree: (deg / 5) * 30, partIndex: 0 }; // Aries (Mars)
        if (deg < 10) return { signIndex: 10, vargaDegree: ((deg - 5) / 5) * 30, partIndex: 1 }; // Aquarius (Saturn)
        if (deg < 18) return { signIndex: 8, vargaDegree: ((deg - 10) / 8) * 30, partIndex: 2 }; // Sagittarius (Jupiter)
        if (deg < 25) return { signIndex: 2, vargaDegree: ((deg - 18) / 7) * 30, partIndex: 3 }; // Gemini (Mercury)
        return { signIndex: 6, vargaDegree: ((deg - 25) / 5) * 30, partIndex: 4 }; // Libra (Venus)
      } else {
        if (deg < 5) return { signIndex: 1, vargaDegree: (deg / 5) * 30, partIndex: 0 }; // Taurus (Venus)
        if (deg < 12) return { signIndex: 5, vargaDegree: ((deg - 5) / 7) * 30, partIndex: 1 }; // Virgo (Mercury)
        if (deg < 20) return { signIndex: 11, vargaDegree: ((deg - 12) / 8) * 30, partIndex: 2 }; // Pisces (Jupiter)
        if (deg < 25) return { signIndex: 9, vargaDegree: ((deg - 20) / 5) * 30, partIndex: 3 }; // Capricorn (Saturn)
        return { signIndex: 7, vargaDegree: ((deg - 25) / 5) * 30, partIndex: 4 }; // Scorpio (Mars)
      }
    }

    case 'D40': {
      // Parashari Khavedamsha: Odd -> Aries(0), Even -> Libra(6)
      const span = 0.75;
      const part = Math.min(39, Math.floor(deg / span));
      const startSign = isOddSign ? 0 : 6;
      const signIndex = (startSign + part) % 12;
      const vargaDegree = (deg - part * span) * 40;
      return { signIndex, vargaDegree, partIndex: part };
    }

    case 'D45': {
      // Parashari Akshavedamsha: Movable -> Aries(0), Fixed -> Leo(4), Dual -> Sag(8)
      const span = 30 / 45;
      const part = Math.min(44, Math.floor(deg / span));
      const startSign = modality === 0 ? 0 : modality === 1 ? 4 : 8;
      const signIndex = (startSign + part) % 12;
      const vargaDegree = (deg - part * span) * 45;
      return { signIndex, vargaDegree, partIndex: part };
    }

    case 'D60': {
      // Parashari Shashtiamsha: count 60 parts of 0.5° from own sign or Aries (chkD60)
      const span = 0.5;
      const part = Math.min(59, Math.floor(deg / span));
      const base = d60Start === 'aries' ? 0 : rashi;
      const signIndex = (base + part) % 12;
      const vargaDegree = (deg - part * span) * 60;
      return { signIndex, vargaDegree, partIndex: part };
    }
  }
}

/**
 * Compute Sripati Bhava Chalita chart data in the exact VargaChartData structure
 * so it renders cleanly in both North Indian and South Indian chart styles.
 */
export function computeBhavaChalitaChart(chart: ChartCalculationResult): VargaChartData {
  const ascSignIndex = chart.ascendant.signIndex;
  const bySign: Record<number, VargaPlanetPlacement[]> = {};
  const byHouse: Record<number, VargaPlanetPlacement[]> = {};
  for (let i = 0; i < 12; i++) {
    bySign[i] = [];
    byHouse[i + 1] = [];
  }

  const planets: VargaPlanetPlacement[] = chart.planets.map((p) => {
    const rashiHouse = ((p.signIndex - ascSignIndex + 12) % 12) + 1;
    const bhavaHouse = p.bhavaHouse;
    // Map Bhava house to its corresponding visual sign slot relative to Lagna sign
    const visualSignIndex = (ascSignIndex + bhavaHouse - 1) % 12;
    const placement: VargaPlanetPlacement = {
      id: p.id,
      abbr: p.abbr,
      sanskritName: p.sanskritName,
      natalLongitude: p.longitude,
      natalDegreeInSign: p.degreeInSign,
      signIndex: visualSignIndex,
      signName: RASHI_NAMES[p.signIndex].en,
      houseNumber: bhavaHouse,
      vargaDegree: p.degreeInSign,
      isRetrograde: p.isRetrograde,
      shiftedFromRashi: bhavaHouse !== rashiHouse,
    };
    bySign[visualSignIndex].push(placement);
    byHouse[bhavaHouse].push(placement);
    return placement;
  });

  return {
    viewId: 'BHAVA',
    code: 'BC',
    name: 'Bhava Chalita',
    sanskrit: 'Sripati Paddhati',
    domain: 'Unequal House Cusps & Bhava Placements',
    isBhavaChalita: true,
    ascendantSignIndex: ascSignIndex,
    ascendantSignName: chart.ascendant.signName,
    ascendantVargaDegree: chart.ascendant.degreeInSign,
    ascendantNatalDegree: chart.ascendant.degreeInSign,
    planets,
    bySign,
    byHouse,
  };
}

export function computeVargaChart(
  chart: ChartCalculationResult,
  viewId: ChartViewId,
  scheme: VargaScheme = 'bphs',
  d60Start: D60StartMode = 'sign'
): VargaChartData {
  if (viewId === 'BHAVA') {
    return computeBhavaChalitaChart(chart);
  }

  const varga = VARGA_DEFINITIONS.find((v) => v.id === viewId) ?? VARGA_DEFINITIONS[0];
  const ascVarga = computeVargaSign(chart.ascendant.longitude, varga.id, scheme, d60Start);

  const bySign: Record<number, VargaPlanetPlacement[]> = {};
  const byHouse: Record<number, VargaPlanetPlacement[]> = {};
  for (let i = 0; i < 12; i++) {
    bySign[i] = [];
    byHouse[i + 1] = [];
  }

  const planets: VargaPlanetPlacement[] = chart.planets.map((p) => {
    const pv = computeVargaSign(p.longitude, varga.id, scheme, d60Start);
    const houseNumber = ((pv.signIndex - ascVarga.signIndex + 12) % 12) + 1;
    const placement: VargaPlanetPlacement = {
      id: p.id,
      abbr: p.abbr,
      sanskritName: p.sanskritName,
      natalLongitude: p.longitude,
      natalDegreeInSign: p.degreeInSign,
      signIndex: pv.signIndex,
      signName: RASHI_NAMES[pv.signIndex].en,
      houseNumber,
      vargaDegree: pv.vargaDegree,
      isRetrograde: p.isRetrograde,
    };
    bySign[pv.signIndex].push(placement);
    byHouse[houseNumber].push(placement);
    return placement;
  });

  return {
    viewId: varga.id,
    code: varga.id,
    name: varga.name,
    sanskrit: varga.sanskrit,
    domain: varga.domain,
    isBhavaChalita: false,
    ascendantSignIndex: ascVarga.signIndex,
    ascendantSignName: RASHI_NAMES[ascVarga.signIndex].en,
    ascendantVargaDegree: ascVarga.vargaDegree,
    ascendantNatalDegree: chart.ascendant.degreeInSign,
    planets,
    bySign,
    byHouse,
  };
}

// ---------------------------------------------------------------------------
// Jaimini Chara Karakas (7-Karaka with BPHS Tie-Breaker & 8-Karaka Schemes)
// ---------------------------------------------------------------------------

export type CharaKarakaScheme = '7' | '8';

export type CharaKarakaCode = 'AK' | 'AmK' | 'BK' | 'MK' | 'PiK' | 'PK' | 'GK' | 'DK';

export interface CharaKarakaInfo {
  code: CharaKarakaCode;
  title: string;
  planetId: PlanetId;
  effectiveDegree: number;
  isTied?: boolean;
  isReplacementRahu?: boolean;
}

export interface CharaKarakaResult {
  list: CharaKarakaInfo[];
  byPlanet: Partial<Record<PlanetId, CharaKarakaInfo>>;
  tieInfo: {
    hasTie: boolean;
    tiedPlanets: [PlanetId, PlanetId] | null;
    sharedCode: CharaKarakaCode | null;
    replacementCode: CharaKarakaCode | null;
    summary: string | null;
  };
}

const KARAKA_LABELS_7: ReadonlyArray<{ code: CharaKarakaCode; title: string }> = [
  { code: 'AK', title: 'Atmakaraka' },
  { code: 'AmK', title: 'Amatyakaraka' },
  { code: 'BK', title: 'Bhratrikaraka' },
  { code: 'MK', title: 'Matrikaraka' },
  { code: 'PK', title: 'Putrakaraka' },
  { code: 'GK', title: 'Gnatikaraka' },
  { code: 'DK', title: 'Darakaraka' },
];

const KARAKA_LABELS_8: ReadonlyArray<{ code: CharaKarakaCode; title: string }> = [
  { code: 'AK', title: 'Atmakaraka' },
  { code: 'AmK', title: 'Amatyakaraka' },
  { code: 'BK', title: 'Bhratrikaraka' },
  { code: 'MK', title: 'Matrikaraka' },
  { code: 'PiK', title: 'Pitrikaraka' },
  { code: 'PK', title: 'Putrakaraka' },
  { code: 'GK', title: 'Gnatikaraka' },
  { code: 'DK', title: 'Darakaraka' },
];

const ONE_ARCMINUTE_DEG = 1 / 60;

export function computeCharaKarakas(
  planets: PlanetPosition[],
  scheme: CharaKarakaScheme
): CharaKarakaResult {
  if (scheme === '8') {
    const eligibleIds: PlanetId[] = [
      'Sun',
      'Moon',
      'Mars',
      'Mercury',
      'Jupiter',
      'Venus',
      'Saturn',
      'Rahu',
    ];
    const candidates = planets
      .filter((p) => eligibleIds.includes(p.id))
      .map((p) => ({
        planetId: p.id,
        effectiveDegree: p.id === 'Rahu' ? 30 - p.degreeInSign : p.degreeInSign,
      }))
      .sort((a, b) => b.effectiveDegree - a.effectiveDegree);

    const list: CharaKarakaInfo[] = [];
    const byPlanet: Partial<Record<PlanetId, CharaKarakaInfo>> = {};

    candidates.forEach((cand, idx) => {
      const label = KARAKA_LABELS_8[idx];
      if (!label) return;
      const info: CharaKarakaInfo = {
        code: label.code,
        title: label.title,
        planetId: cand.planetId,
        effectiveDegree: cand.effectiveDegree,
      };
      list.push(info);
      byPlanet[cand.planetId] = info;
    });

    return {
      list,
      byPlanet,
      tieInfo: {
        hasTie: false,
        tiedPlanets: null,
        sharedCode: null,
        replacementCode: null,
        summary: null,
      },
    };
  }

  // 7-Karaka Mode with Traditional BPHS 1-Arcminute Tie-Breaker
  const eligibleIds7: PlanetId[] = [
    'Sun',
    'Moon',
    'Mars',
    'Mercury',
    'Jupiter',
    'Venus',
    'Saturn',
  ];

  const sorted7 = planets
    .filter((p) => eligibleIds7.includes(p.id))
    .map((p) => ({
      planetId: p.id,
      effectiveDegree: p.degreeInSign,
    }))
    .sort((a, b) => b.effectiveDegree - a.effectiveDegree);

  // Detect any pair tied within 1 arcminute (0.0166667°)
  let tieIndex = -1;
  for (let i = 0; i < sorted7.length - 1; i++) {
    if (Math.abs(sorted7[i].effectiveDegree - sorted7[i + 1].effectiveDegree) <= ONE_ARCMINUTE_DEG) {
      tieIndex = i;
      break;
    }
  }

  const list: CharaKarakaInfo[] = [];
  const byPlanet: Partial<Record<PlanetId, CharaKarakaInfo>> = {};

  if (tieIndex === -1) {
    sorted7.forEach((cand, idx) => {
      const label = KARAKA_LABELS_7[idx];
      const info: CharaKarakaInfo = {
        code: label.code,
        title: label.title,
        planetId: cand.planetId,
        effectiveDegree: cand.effectiveDegree,
      };
      list.push(info);
      byPlanet[cand.planetId] = info;
    });

    return {
      list,
      byPlanet,
      tieInfo: {
        hasTie: false,
        tiedPlanets: null,
        sharedCode: null,
        replacementCode: null,
        summary: null,
      },
    };
  }

  // BPHS Tie-Breaker triggered:
  // Two planets at tieIndex & tieIndex+1 share a single Karaka rank (joint Karakas),
  // and Rahu (30° - degreeInSign) is inducted and sorted by effective degree alongside
  // all other planets to produce the complete 7-Karaka hierarchy (AK..DK).
  const pA = sorted7[tieIndex];
  const pB = sorted7[tieIndex + 1];
  const rahuPlanet = planets.find((p) => p.id === 'Rahu');

  interface KarakaRankGroup {
    sortDegree: number;
    members: Array<{
      planetId: PlanetId;
      effectiveDegree: number;
      isTied?: boolean;
      isReplacementRahu?: boolean;
    }>;
  }

  const groups: KarakaRankGroup[] = [];

  for (let i = 0; i < sorted7.length; i++) {
    if (i === tieIndex) {
      groups.push({
        sortDegree: (pA.effectiveDegree + pB.effectiveDegree) / 2,
        members: [
          { planetId: pA.planetId, effectiveDegree: pA.effectiveDegree, isTied: true },
          { planetId: pB.planetId, effectiveDegree: pB.effectiveDegree, isTied: true },
        ],
      });
      i += 1; // Skip tieIndex + 1 (already paired)
    } else {
      groups.push({
        sortDegree: sorted7[i].effectiveDegree,
        members: [
          {
            planetId: sorted7[i].planetId,
            effectiveDegree: sorted7[i].effectiveDegree,
          },
        ],
      });
    }
  }

  if (rahuPlanet) {
    const rahuEffective = 30 - rahuPlanet.degreeInSign;
    groups.push({
      sortDegree: rahuEffective,
      members: [
        {
          planetId: 'Rahu',
          effectiveDegree: rahuEffective,
          isReplacementRahu: true,
        },
      ],
    });
  }

  // Sort all 7 rank-groups descending by effective degree
  groups.sort((a, b) => b.sortDegree - a.sortDegree);

  let sharedCode: CharaKarakaCode | null = null;
  let replacementCode: CharaKarakaCode | null = null;

  groups.forEach((group, rankIdx) => {
    const label = KARAKA_LABELS_7[rankIdx];
    if (!label) return;
    for (const member of group.members) {
      const info: CharaKarakaInfo = {
        code: label.code,
        title: label.title,
        planetId: member.planetId,
        effectiveDegree: member.effectiveDegree,
        isTied: member.isTied,
        isReplacementRahu: member.isReplacementRahu,
      };
      if (member.isTied) sharedCode = label.code;
      if (member.isReplacementRahu) replacementCode = label.code;
      list.push(info);
      byPlanet[member.planetId] = info;
    }
  });

  return {
    list,
    byPlanet,
    tieInfo: {
      hasTie: true,
      tiedPlanets: [pA.planetId, pB.planetId],
      sharedCode,
      replacementCode,
      summary: `Degree tie (< 1') detected between ${pA.planetId} & ${pB.planetId} (joint ${sharedCode ?? ''}). Per BPHS, Rahu (30° − deg) is inducted and ranked by degree as ${replacementCode ?? ''}.`,
    },
  };
}
