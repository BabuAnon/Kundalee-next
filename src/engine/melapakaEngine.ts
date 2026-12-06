/**
 * Pure Vinay Jha (Phalit.exe v9.6.3) Melapaka Chakra & 36-Point Ashtakoota Engine — Update v1.6
 *
 * Implements:
 * - Complete 108-Pada Avakahada Chakra (Rashi, Nakshatra, Pada 1–4, Roman & Devanagari syllables)
 * - Exact Parashari / Muhurta Chintamani / Phalit.exe 8-Koota (36-point) compatibility engine:
 *   1. Varna (1)
 *   2. Vashya (2) — with Phalit.exe Cancer = Keeta mapping
 *   3. Tara (3) — bidirectional 9-fold Nakshatra count (0 / 1.5 / 3)
 *   4. Yoni (4) — classical 14×14 animal Yoni matrix (0 / 1 / 2 / 3 / 4)
 *   5. Graha Maitri (5) — Naisargika Rashi-lord friendship (0 / 0.5 / 1 / 3 / 4 / 5)
 *   6. Gana (6) — Deva / Manushya / Rakshasa (0 / 1 / 5 / 6)
 *   7. Bhakoot (7) — Rashi-to-Rashi distance (0 / 7) + classical cancellation notes
 *   8. Nadi (8) — Adi / Madhya / Antya (0 / 8) + classical exception notes
 * - Roman & Devanagari Namakshar (syllable) lookup
 *
 * 100% deterministic client-side TypeScript. Zero AI/external API calls.
 */

import { RASHI_LORDS } from './kundaleeAnalysis';
import {
  NAKSHATRA_LIST,
  PlanetId,
  RASHI_NAMES,
  normalize360,
  positiveMod,
} from './suryaSiddhanta';

export type VarnaType = 'Brahmin' | 'Kshatriya' | 'Vaishya' | 'Shudra';
export type VashyaType =
  | 'Chatushpada'
  | 'Manava'
  | 'Jalachara'
  | 'Vanachara'
  | 'Keeta';
export type GanaType = 'Deva' | 'Manushya' | 'Rakshasa';
export type NadiType = 'Adi' | 'Madhya' | 'Antya';
export type YoniAnimal =
  | 'Ashwa'
  | 'Gaja'
  | 'Mesha'
  | 'Sarpa'
  | 'Shwana'
  | 'Maarjar'
  | 'Mushaka'
  | 'Gau'
  | 'Mahisha'
  | 'Vyaghra'
  | 'Mriga'
  | 'Vanara'
  | 'Nakula'
  | 'Simha';

export type ClassicalRashiLord =
  | 'Sun'
  | 'Moon'
  | 'Mars'
  | 'Mercury'
  | 'Jupiter'
  | 'Venus'
  | 'Saturn';

export type NativeRole = 'groom' | 'bride';

export type ScoreBand = 'strong' | 'moderate' | 'weak';

export interface PadaInfo {
  /** 0..107 global Pada index around the 360° zodiac (3°20' each) */
  padaIndex: number;
  /** 0..11 Rashi index */
  signIndex: number;
  signName: string;
  signAbbr: string;
  signSanskrit: string;
  rashiLord: ClassicalRashiLord;
  /** 0..26 Nakshatra index */
  nakshatraIndex: number;
  nakshatraNumber: number; // 1..27
  nakshatraName: string;
  nakshatraLord: PlanetId;
  /** 1..4 Pada within Nakshatra */
  pada: 1 | 2 | 3 | 4;
  /** Primary Roman syllable (Phalit.exe / Avakahada convention) */
  syllable: string;
  /** Devanagari Namakshar syllable */
  devanagari: string;
  /** Lowercase search aliases (Roman + Devanagari variants) */
  aliases: ReadonlyArray<string>;
  /** Start and midpoint longitude in sidereal 360° */
  startDeg: number;
  midDeg: number;
  endDeg: number;
  /** Ashtakoota attributes */
  varna: VarnaType;
  vashya: VashyaType;
  yoni: YoniAnimal;
  yoniIndex: number;
  gana: GanaType;
  nadi: NadiType;
}

export interface KootaItem {
  id:
    | 'varna'
    | 'vashya'
    | 'tara'
    | 'yoni'
    | 'maitri'
    | 'gana'
    | 'bhakoot'
    | 'nadi';
  label: string;
  sanskrit: string;
  score: number;
  maxScore: number;
  nativeValue: string;
  partnerValue: string;
  detail: string;
  isDosha: boolean;
  exceptionNote?: string;
}

export interface AshtakootaResult {
  nativePada: PadaInfo;
  partnerPada: PadaInfo;
  nativeRole: NativeRole;
  totalScore: number;
  maxScore: 36;
  band: ScoreBand;
  verdict: string;
  hasNadiDosha: boolean;
  hasBhakootDosha: boolean;
  hasGanaDosha: boolean;
  kootas: ReadonlyArray<KootaItem>;
  byId: Record<KootaItem['id'], KootaItem>;
  doshaNotes: ReadonlyArray<string>;
}

export interface MelapakaWheelSegment {
  pada: PadaInfo;
  score: number;
  band: ScoreBand;
  hasNadiDosha: boolean;
  hasBhakootDosha: boolean;
}

// ============================================================================
// CLASSICAL AVAKAHADA TABLES (PHALIT.EXE v9.6.3 PARITY)
// ============================================================================

const VARNA_BY_SIGN: ReadonlyArray<VarnaType> = [
  'Kshatriya', // 0 Aries
  'Vaishya', // 1 Taurus
  'Shudra', // 2 Gemini
  'Brahmin', // 3 Cancer
  'Kshatriya', // 4 Leo
  'Vaishya', // 5 Virgo
  'Shudra', // 6 Libra
  'Brahmin', // 7 Scorpio
  'Kshatriya', // 8 Sagittarius
  'Vaishya', // 9 Capricorn
  'Shudra', // 10 Aquarius
  'Brahmin', // 11 Pisces
];

const VARNA_RANK: Record<VarnaType, number> = {
  Shudra: 1,
  Vaishya: 2,
  Kshatriya: 3,
  Brahmin: 4,
};

/**
 * Vashya determination matching Phalit.exe v9.6.3:
 * - Aries, Taurus: Chatushpada
 * - Gemini, Virgo, Libra, Aquarius: Manava
 * - Cancer, Scorpio: Keeta
 * - Leo: Vanachara
 * - Pisces: Jalachara
 * - Sagittarius: 0°–15° Manava, 15°–30° Chatushpada
 * - Capricorn: 0°–15° Chatushpada, 15°–30° Jalachara
 */
export function getVashyaForLongitude(longitude: number): VashyaType {
  const norm = normalize360(longitude);
  const signIndex = Math.floor(norm / 30) % 12;
  const degInSign = norm - signIndex * 30;

  switch (signIndex) {
    case 0:
    case 1:
      return 'Chatushpada';
    case 2:
    case 5:
    case 6:
    case 10:
      return 'Manava';
    case 3:
    case 7:
      return 'Keeta';
    case 4:
      return 'Vanachara';
    case 8:
      return degInSign < 15 ? 'Manava' : 'Chatushpada';
    case 9:
      return degInSign < 15 ? 'Chatushpada' : 'Jalachara';
    case 11:
    default:
      return 'Jalachara';
  }
}

const VASHYA_ORDER: ReadonlyArray<VashyaType> = [
  'Chatushpada',
  'Manava',
  'Jalachara',
  'Vanachara',
  'Keeta',
];

/**
 * Classical 5×5 Vashya scoring matrix (Row = Groom, Col = Bride):
 * Order: Chatushpada, Manava, Jalachara, Vanachara, Keeta
 * Verified against Phalit.exe benchmark: Chatushpada vs Keeta = 1.
 */
const VASHYA_MATRIX: ReadonlyArray<ReadonlyArray<number>> = [
  // Chat, Man, Jal, Van, Kee
  [2, 1, 1, 0.5, 1], // Chatushpada
  [1, 2, 0.5, 0, 1], // Manava
  [1, 0.5, 2, 1, 1], // Jalachara
  [0, 0, 1, 2, 0], // Vanachara
  [1, 1, 1, 0, 2], // Keeta
];

const YONI_ANIMALS: ReadonlyArray<YoniAnimal> = [
  'Ashwa', // 0 Horse
  'Gaja', // 1 Elephant
  'Mesha', // 2 Sheep
  'Sarpa', // 3 Serpent
  'Shwana', // 4 Dog
  'Maarjar', // 5 Cat
  'Mushaka', // 6 Rat
  'Gau', // 7 Cow
  'Mahisha', // 8 Buffalo
  'Vyaghra', // 9 Tiger
  'Mriga', // 10 Deer
  'Vanara', // 11 Monkey
  'Nakula', // 12 Mongoose
  'Simha', // 13 Lion
];

const YONI_ENGLISH: Record<YoniAnimal, string> = {
  Ashwa: 'Horse',
  Gaja: 'Elephant',
  Mesha: 'Sheep',
  Sarpa: 'Serpent',
  Shwana: 'Dog',
  Maarjar: 'Cat',
  Mushaka: 'Rat',
  Gau: 'Cow',
  Mahisha: 'Buffalo',
  Vyaghra: 'Tiger',
  Mriga: 'Deer',
  Vanara: 'Monkey',
  Nakula: 'Mongoose',
  Simha: 'Lion',
};

/** 27 Nakshatras -> Yoni index (0..13) */
const NAKSHATRA_YONI_INDEX: ReadonlyArray<number> = [
  0, // 1 Ashwini: Ashwa
  1, // 2 Bharani: Gaja
  2, // 3 Krittika: Mesha
  3, // 4 Rohini: Sarpa
  3, // 5 Mrigashira: Sarpa
  4, // 6 Ardra: Shwana
  5, // 7 Punarvasu: Maarjar
  2, // 8 Pushya: Mesha
  5, // 9 Ashlesha: Maarjar
  6, // 10 Magha: Mushaka
  6, // 11 Purva Phalguni: Mushaka
  7, // 12 Uttara Phalguni: Gau
  8, // 13 Hasta: Mahisha
  9, // 14 Chitra: Vyaghra
  8, // 15 Swati: Mahisha
  9, // 16 Vishakha: Vyaghra
  10, // 17 Anuradha: Mriga
  10, // 18 Jyeshtha: Mriga
  4, // 19 Mula: Shwana
  11, // 20 Purva Ashadha: Vanara
  12, // 21 Uttara Ashadha: Nakula
  11, // 22 Shravana: Vanara
  13, // 23 Dhanishtha: Simha
  0, // 24 Shatabhisha: Ashwa
  13, // 25 Purva Bhadrapada: Simha
  7, // 26 Uttara Bhadrapada: Gau
  1, // 27 Revati: Gaja
];

/** Classical symmetric 14×14 Parashari / Muhurta Chintamani Yoni compatibility matrix */
const YONI_MATRIX: ReadonlyArray<ReadonlyArray<number>> = [
  // Ash Gaj Mes Sar Shw Mar Mus Gau Mah Vya Mri Van Nak Sim
  [4, 2, 2, 3, 2, 2, 2, 1, 0, 1, 3, 3, 2, 1], // 0 Ashwa
  [2, 4, 3, 3, 2, 2, 2, 2, 3, 1, 2, 3, 2, 0], // 1 Gaja
  [2, 3, 4, 2, 1, 2, 1, 3, 3, 1, 2, 0, 3, 1], // 2 Mesha
  [3, 3, 2, 4, 2, 2, 1, 1, 1, 2, 2, 2, 0, 2], // 3 Sarpa
  [2, 2, 1, 2, 4, 2, 1, 2, 2, 1, 0, 2, 1, 1], // 4 Shwana
  [2, 2, 2, 2, 2, 4, 0, 2, 2, 1, 3, 3, 2, 1], // 5 Maarjar
  [2, 2, 1, 1, 1, 0, 4, 2, 2, 2, 2, 2, 1, 2], // 6 Mushaka
  [1, 2, 3, 1, 2, 2, 2, 4, 3, 0, 3, 2, 2, 1], // 7 Gau
  [0, 3, 3, 1, 2, 2, 2, 3, 4, 1, 2, 2, 2, 1], // 8 Mahisha
  [1, 1, 1, 2, 1, 1, 2, 0, 1, 4, 1, 1, 2, 1], // 9 Vyaghra
  [3, 2, 2, 2, 0, 3, 2, 3, 2, 1, 4, 2, 2, 1], // 10 Mriga
  [3, 3, 0, 2, 2, 3, 2, 2, 2, 1, 2, 4, 3, 2], // 11 Vanara
  [2, 2, 3, 0, 1, 2, 1, 2, 2, 2, 2, 3, 4, 2], // 12 Nakula
  [1, 0, 1, 2, 1, 1, 2, 1, 1, 1, 1, 2, 2, 4], // 13 Simha
];

/** 27 Nakshatras -> Gana */
const NAKSHATRA_GANA: ReadonlyArray<GanaType> = [
  'Deva', // 1 Ashwini
  'Manushya', // 2 Bharani
  'Rakshasa', // 3 Krittika
  'Manushya', // 4 Rohini
  'Deva', // 5 Mrigashira
  'Manushya', // 6 Ardra
  'Deva', // 7 Punarvasu
  'Deva', // 8 Pushya
  'Rakshasa', // 9 Ashlesha
  'Rakshasa', // 10 Magha
  'Manushya', // 11 Purva Phalguni
  'Manushya', // 12 Uttara Phalguni
  'Deva', // 13 Hasta
  'Rakshasa', // 14 Chitra
  'Deva', // 15 Swati
  'Rakshasa', // 16 Vishakha
  'Deva', // 17 Anuradha
  'Rakshasa', // 18 Jyeshtha
  'Rakshasa', // 19 Mula
  'Manushya', // 20 Purva Ashadha
  'Manushya', // 21 Uttara Ashadha
  'Deva', // 22 Shravana
  'Rakshasa', // 23 Dhanishtha
  'Rakshasa', // 24 Shatabhisha
  'Manushya', // 25 Purva Bhadrapada
  'Manushya', // 26 Uttara Bhadrapada
  'Deva', // 27 Revati
];

/** 27 Nakshatras -> Nadi (serpentine 3-fold Adi / Madhya / Antya) */
const NAKSHATRA_NADI: ReadonlyArray<NadiType> = [
  'Adi', 'Madhya', 'Antya', // Ashwini, Bharani, Krittika
  'Antya', 'Madhya', 'Adi', // Rohini, Mrigashira, Ardra
  'Adi', 'Madhya', 'Antya', // Punarvasu, Pushya, Ashlesha
  'Antya', 'Madhya', 'Adi', // Magha, P.Phalguni, U.Phalguni
  'Adi', 'Madhya', 'Antya', // Hasta, Chitra, Swati
  'Antya', 'Madhya', 'Adi', // Vishakha, Anuradha, Jyeshtha
  'Adi', 'Madhya', 'Antya', // Mula, P.Ashadha, U.Ashadha
  'Antya', 'Madhya', 'Adi', // Shravana, Dhanishtha, Shatabhisha
  'Adi', 'Madhya', 'Antya', // P.Bhadrapada, U.Bhadrapada, Revati
];

const TARA_NAMES: ReadonlyArray<string> = [
  'Janma',
  'Sampat',
  'Vipat',
  'Kshema',
  'Pratyari',
  'Sadhaka',
  'Naidhana',
  'Mitra',
  'Parama Mitra',
];

/** BPHS Ch. 3 Naisargika (Natural) Planetary Relationships */
const NATURAL_FRIENDS: Record<ClassicalRashiLord, ReadonlyArray<ClassicalRashiLord>> = {
  Sun: ['Moon', 'Mars', 'Jupiter'],
  Moon: ['Sun', 'Mercury'],
  Mars: ['Sun', 'Moon', 'Jupiter'],
  Mercury: ['Sun', 'Venus'],
  Jupiter: ['Sun', 'Moon', 'Mars'],
  Venus: ['Mercury', 'Saturn'],
  Saturn: ['Mercury', 'Venus'],
};

const NATURAL_ENEMIES: Record<ClassicalRashiLord, ReadonlyArray<ClassicalRashiLord>> = {
  Sun: ['Venus', 'Saturn'],
  Moon: [],
  Mars: ['Mercury'],
  Mercury: ['Moon'],
  Jupiter: ['Mercury', 'Venus'],
  Venus: ['Sun', 'Moon'],
  Saturn: ['Sun', 'Moon', 'Mars'],
};

function getNaturalRelation(
  from: ClassicalRashiLord,
  to: ClassicalRashiLord
): 'Friend' | 'Neutral' | 'Enemy' {
  if (from === to) return 'Friend';
  if (NATURAL_FRIENDS[from].includes(to)) return 'Friend';
  if (NATURAL_ENEMIES[from].includes(to)) return 'Enemy';
  return 'Neutral';
}

function computeGrahaMaitriScore(
  lordA: ClassicalRashiLord,
  lordB: ClassicalRashiLord
): { score: number; relationLabel: string } {
  if (lordA === lordB) {
    return { score: 5, relationLabel: 'Same Lord (Adhipati)' };
  }
  const rAB = getNaturalRelation(lordA, lordB);
  const rBA = getNaturalRelation(lordB, lordA);

  if (rAB === 'Friend' && rBA === 'Friend') {
    return { score: 5, relationLabel: 'Mutual Friends' };
  }
  if (
    (rAB === 'Friend' && rBA === 'Neutral') ||
    (rAB === 'Neutral' && rBA === 'Friend')
  ) {
    return { score: 4, relationLabel: 'Friend & Neutral' };
  }
  if (rAB === 'Neutral' && rBA === 'Neutral') {
    return { score: 3, relationLabel: 'Mutual Neutrals' };
  }
  if (
    (rAB === 'Friend' && rBA === 'Enemy') ||
    (rAB === 'Enemy' && rBA === 'Friend')
  ) {
    return { score: 1, relationLabel: 'Friend & Enemy' };
  }
  if (
    (rAB === 'Neutral' && rBA === 'Enemy') ||
    (rAB === 'Enemy' && rBA === 'Neutral')
  ) {
    return { score: 0.5, relationLabel: 'Neutral & Enemy' };
  }
  return { score: 0, relationLabel: 'Mutual Enemies' };
}

/**
 * 108 Avakahada Chakra Nakshatra Pada syllables (27 × 4),
 * matching North Indian / Kashi Panchanga / Phalit.exe v9.6.3.
 */
interface RawSyllableSpec {
  roman: string;
  dev: string;
  extraAliases?: ReadonlyArray<string>;
}

const NAKSHATRA_SYLLABLES_108: ReadonlyArray<RawSyllableSpec> = [
  // 1. Ashwini
  { roman: 'chu', dev: 'चू', extraAliases: ['choo', 'चु'] },
  { roman: 'che', dev: 'चे' },
  { roman: 'cho', dev: 'चो' },
  { roman: 'la', dev: 'ला', extraAliases: ['laa', 'ल'] },
  // 2. Bharani
  { roman: 'li', dev: 'ली', extraAliases: ['lee', 'लि'] },
  { roman: 'lu', dev: 'लू', extraAliases: ['loo', 'लु'] },
  { roman: 'le', dev: 'ले' },
  { roman: 'lo', dev: 'लो' },
  // 3. Krittika
  { roman: 'a', dev: 'अ', extraAliases: ['aa', 'आ'] },
  { roman: 'i', dev: 'ई', extraAliases: ['ee', 'इ'] },
  { roman: 'u', dev: 'ऊ', extraAliases: ['oo', 'उ'] },
  { roman: 'e', dev: 'ए', extraAliases: ['ae', 'ay'] },
  // 4. Rohini
  { roman: 'o', dev: 'ओ' },
  { roman: 'va', dev: 'वा', extraAliases: ['ba', 'wa', 'व', 'ब'] },
  { roman: 'vi', dev: 'वी', extraAliases: ['bi', 'wi', 'vee', 'वि', 'बि'] },
  { roman: 'vu', dev: 'वू', extraAliases: ['bu', 'wu', 'voo', 'वु', 'बु'] },
  // 5. Mrigashira
  { roman: 've', dev: 'वे', extraAliases: ['be', 'we'] },
  { roman: 'vo', dev: 'वो', extraAliases: ['bo', 'wo'] },
  { roman: 'ka', dev: 'का', extraAliases: ['kaa', 'क'] },
  { roman: 'ki', dev: 'की', extraAliases: ['kee', 'कि'] },
  // 6. Ardra
  { roman: 'ku', dev: 'कू', extraAliases: ['koo', 'कु'] },
  { roman: 'gha', dev: 'घ', extraAliases: ['gh'] },
  { roman: 'nga', dev: 'ङ', extraAliases: ['ang', 'na'] },
  { roman: 'chha', dev: 'छ', extraAliases: ['cha', 'chh'] },
  // 7. Punarvasu
  { roman: 'ke', dev: 'के' },
  { roman: 'ko', dev: 'को' },
  { roman: 'ha', dev: 'हा', extraAliases: ['haa', 'ह'] },
  { roman: 'hi', dev: 'ही', extraAliases: ['hee', 'हि'] },
  // 8. Pushya
  { roman: 'hu', dev: 'हू', extraAliases: ['hoo', 'हु'] },
  { roman: 'he', dev: 'हे' },
  { roman: 'ho', dev: 'हो' },
  { roman: 'Da', dev: 'डा', extraAliases: ['daa', 'ड'] },
  // 9. Ashlesha
  { roman: 'Di', dev: 'डी', extraAliases: ['dee', 'डि'] },
  { roman: 'Du', dev: 'डू', extraAliases: ['doo', 'डु'] },
  { roman: 'De', dev: 'डे' },
  { roman: 'Do', dev: 'डो' },
  // 10. Magha
  { roman: 'ma', dev: 'मा', extraAliases: ['maa', 'म'] },
  { roman: 'mi', dev: 'मी', extraAliases: ['mee', 'मि'] },
  { roman: 'mu', dev: 'मू', extraAliases: ['moo', 'मु'] },
  { roman: 'me', dev: 'मे' },
  // 11. Purva Phalguni
  { roman: 'mo', dev: 'मो' },
  { roman: 'Ta', dev: 'टा', extraAliases: ['taa', 'ट'] },
  { roman: 'Ti', dev: 'टी', extraAliases: ['tee', 'टि'] },
  { roman: 'Tu', dev: 'टू', extraAliases: ['too', 'टु'] },
  // 12. Uttara Phalguni
  { roman: 'Te', dev: 'टे' },
  { roman: 'To', dev: 'टो' },
  { roman: 'pa', dev: 'पा', extraAliases: ['paa', 'प'] },
  { roman: 'pi', dev: 'पी', extraAliases: ['pee', 'पि'] },
  // 13. Hasta
  { roman: 'pu', dev: 'पू', extraAliases: ['poo', 'पु'] },
  { roman: 'sha', dev: 'ष', extraAliases: ['sh', 'shha'] },
  { roman: 'Na', dev: 'ण', extraAliases: ['ana'] },
  { roman: 'Tha', dev: 'ठ', extraAliases: ['thh'] },
  // 14. Chitra
  { roman: 'pe', dev: 'पे' },
  { roman: 'po', dev: 'पो' },
  { roman: 'ra', dev: 'रा', extraAliases: ['raa', 'र'] },
  { roman: 'ri', dev: 'री', extraAliases: ['ree', 'रि'] },
  // 15. Swati
  { roman: 'ru', dev: 'रू', extraAliases: ['roo', 'रु'] },
  { roman: 're', dev: 'रे' },
  { roman: 'ro', dev: 'रो' },
  { roman: 'ta', dev: 'ता', extraAliases: ['taa', 'त'] },
  // 16. Vishakha
  { roman: 'ti', dev: 'ती', extraAliases: ['tee', 'ति'] },
  { roman: 'tu', dev: 'तू', extraAliases: ['too', 'तु'] },
  { roman: 'te', dev: 'ते' },
  { roman: 'to', dev: 'तो' },
  // 17. Anuradha
  { roman: 'na', dev: 'ना', extraAliases: ['naa', 'न'] },
  { roman: 'ni', dev: 'नी', extraAliases: ['nee', 'नि'] },
  { roman: 'nu', dev: 'नू', extraAliases: ['noo', 'नु'] },
  { roman: 'ne', dev: 'ने' },
  // 18. Jyeshtha
  { roman: 'no', dev: 'नो' },
  { roman: 'ya', dev: 'या', extraAliases: ['yaa', 'य'] },
  { roman: 'yi', dev: 'यी', extraAliases: ['yee', 'यि'] },
  { roman: 'yu', dev: 'यू', extraAliases: ['yoo', 'यु'] },
  // 19. Mula
  { roman: 'ye', dev: 'ये' },
  { roman: 'yo', dev: 'यो' },
  { roman: 'bha', dev: 'भा', extraAliases: ['bhaa', 'भ'] },
  { roman: 'bhi', dev: 'भी', extraAliases: ['bhee', 'भि'] },
  // 20. Purva Ashadha
  { roman: 'bhu', dev: 'भू', extraAliases: ['bhoo', 'भु'] },
  { roman: 'dha', dev: 'धा', extraAliases: ['dhaa', 'ध'] },
  { roman: 'pha', dev: 'फा', extraAliases: ['fa', 'faa', 'फ'] },
  { roman: 'Dha', dev: 'ढा', extraAliases: ['dhaa', 'ढ'] },
  // 21. Uttara Ashadha
  { roman: 'bhe', dev: 'भे' },
  { roman: 'bho', dev: 'भो' },
  { roman: 'ja', dev: 'जा', extraAliases: ['jaa', 'ज'] },
  { roman: 'ji', dev: 'जी', extraAliases: ['jee', 'जि'] },
  // 22. Shravana
  { roman: 'khi', dev: 'खी', extraAliases: ['ju', 'joo', 'khee', 'खि', 'जू'] },
  { roman: 'khu', dev: 'खू', extraAliases: ['je', 'khoo', 'खु', 'जे'] },
  { roman: 'khe', dev: 'खे', extraAliases: ['jo', 'जो'] },
  { roman: 'kho', dev: 'खो', extraAliases: ['gha', 'ghee', 'घा'] },
  // 23. Dhanishtha
  { roman: 'ga', dev: 'गा', extraAliases: ['gaa', 'ग'] },
  { roman: 'gi', dev: 'गी', extraAliases: ['gee', 'गि'] },
  { roman: 'gu', dev: 'गू', extraAliases: ['goo', 'गु'] },
  { roman: 'ge', dev: 'गे' },
  // 24. Shatabhisha
  { roman: 'go', dev: 'गो' },
  { roman: 'sa', dev: 'सा', extraAliases: ['saa', 'स'] },
  { roman: 'si', dev: 'सी', extraAliases: ['see', 'सि'] },
  { roman: 'su', dev: 'सू', extraAliases: ['soo', 'सु'] },
  // 25. Purva Bhadrapada
  { roman: 'se', dev: 'से' },
  { roman: 'so', dev: 'सो' },
  { roman: 'da', dev: 'दा', extraAliases: ['daa', 'द'] },
  { roman: 'di', dev: 'दी', extraAliases: ['dee', 'दि'] },
  // 26. Uttara Bhadrapada
  { roman: 'du', dev: 'दू', extraAliases: ['doo', 'दु'] },
  { roman: 'tha', dev: 'थ', extraAliases: ['th'] },
  { roman: 'jha', dev: 'झ', extraAliases: ['jh'] },
  { roman: 'nya', dev: 'ञ', extraAliases: ['jna', 'gy', 'gya', 'da'] },
  // 27. Revati
  { roman: 'de', dev: 'दे' },
  { roman: 'do', dev: 'दो' },
  { roman: 'cha', dev: 'चा', extraAliases: ['chaa', 'च'] },
  { roman: 'chi', dev: 'ची', extraAliases: ['chee', 'चि'] },
];

const PADA_SPAN_DEG = 360 / 108; // 3.333333...°

/** Precomputed 108-Pada Avakahada table */
export const PADA_TABLE_108: ReadonlyArray<PadaInfo> = Array.from(
  { length: 108 },
  (_, padaIndex) => {
    const startDeg = padaIndex * PADA_SPAN_DEG;
    const midDeg = startDeg + PADA_SPAN_DEG / 2;
    const endDeg = startDeg + PADA_SPAN_DEG;
    const signIndex = Math.floor(padaIndex / 9);
    const signMeta = RASHI_NAMES[signIndex];
    const nakshatraIndex = Math.floor(padaIndex / 4);
    const nakMeta = NAKSHATRA_LIST[nakshatraIndex];
    const pada = ((padaIndex % 4) + 1) as 1 | 2 | 3 | 4;
    const syl = NAKSHATRA_SYLLABLES_108[padaIndex];
    const yoniIndex = NAKSHATRA_YONI_INDEX[nakshatraIndex];
    const rashiLord = RASHI_LORDS[signIndex] as ClassicalRashiLord;

    // For half-sign Vashya boundaries (Sag 15° = padaIndex 76.5, Cap 15° = padaIndex 85.5),
    // pada 76 (P.Ashadha P1, 13°20'–16°40') -> Manava by midpoint <= 15;
    // pada 85 (Shravana P2, 13°20'–16°40') -> Chatushpada by midpoint <= 15.
    const vashyaSampleLon = midDeg - 1e-6;
    const vashya = getVashyaForLongitude(vashyaSampleLon);

    const aliasSet = new Set<string>([
      syl.roman.toLowerCase(),
      syl.dev,
      ...(syl.extraAliases ?? []).map((a) => a.toLowerCase()),
    ]);

    return {
      padaIndex,
      signIndex,
      signName: signMeta.en,
      signAbbr: signMeta.abbr,
      signSanskrit: signMeta.sa,
      rashiLord,
      nakshatraIndex,
      nakshatraNumber: nakshatraIndex + 1,
      nakshatraName: nakMeta.name,
      nakshatraLord: nakMeta.lord,
      pada,
      syllable: syl.roman,
      devanagari: syl.dev,
      aliases: Array.from(aliasSet),
      startDeg,
      midDeg,
      endDeg,
      varna: VARNA_BY_SIGN[signIndex],
      vashya,
      yoni: YONI_ANIMALS[yoniIndex],
      yoniIndex,
      gana: NAKSHATRA_GANA[nakshatraIndex],
      nadi: NAKSHATRA_NADI[nakshatraIndex],
    };
  }
);

export function getPadaIndexFromLongitude(longitude: number): number {
  const norm = normalize360(longitude);
  return Math.min(107, Math.floor(norm / PADA_SPAN_DEG));
}

export function getPadaInfo(
  padaIndex: number,
  exactLongitude?: number
): PadaInfo {
  const idx = positiveMod(Math.round(padaIndex), 108);
  const base = PADA_TABLE_108[idx];
  if (exactLongitude === undefined) {
    return base;
  }
  const exactVashya = getVashyaForLongitude(exactLongitude);
  if (exactVashya === base.vashya) {
    return base;
  }
  return { ...base, vashya: exactVashya };
}

export function getScoreBand(totalScore: number, hasNadiDosha: boolean): ScoreBand {
  if (totalScore >= 28 && !hasNadiDosha) return 'strong';
  if (totalScore >= 28 && hasNadiDosha) return 'moderate';
  if (totalScore >= 18 && !hasNadiDosha) return 'moderate';
  return 'weak';
}

/**
 * Pure score color band strictly matching visual guidelines:
 * ≥ 28 strong green, 18–27.5 moderate amber, < 18 or Nadi-dosha red.
 */
export function getWheelSegmentBand(
  totalScore: number,
  hasNadiDosha: boolean
): ScoreBand {
  if (hasNadiDosha || totalScore < 18) return 'weak';
  if (totalScore >= 28) return 'strong';
  return 'moderate';
}

export function getVerdictLabel(totalScore: number, hasNadiDosha: boolean): string {
  if (hasNadiDosha && totalScore < 18) return 'Weak · Nadi Dosha';
  if (hasNadiDosha) return 'Caution · Nadi Dosha';
  if (totalScore >= 28) return 'Excellent Match';
  if (totalScore >= 24) return 'Very Good Match';
  if (totalScore >= 18) return 'Acceptable Match';
  return 'Below Threshold';
}

/**
 * Compute full 36-point Parashari / Phalit.exe v9.6.3 Ashtakoota score.
 */
export function computeAshtakoota(
  nativePadaIndex: number,
  partnerPadaIndex: number,
  options?: {
    nativeRole?: NativeRole;
    nativeExactLon?: number;
    partnerExactLon?: number;
  }
): AshtakootaResult {
  const nativeRole: NativeRole = options?.nativeRole ?? 'groom';
  const nativePada = getPadaInfo(nativePadaIndex, options?.nativeExactLon);
  const partnerPada = getPadaInfo(partnerPadaIndex, options?.partnerExactLon);

  const groom = nativeRole === 'groom' ? nativePada : partnerPada;
  const bride = nativeRole === 'groom' ? partnerPada : nativePada;

  // 1. VARNA (max 1): Groom Varna >= Bride Varna -> 1 else 0
  const varnaScore =
    VARNA_RANK[groom.varna] >= VARNA_RANK[bride.varna] ? 1 : 0;
  const varnaDetail =
    varnaScore === 1
      ? groom.varna === bride.varna
        ? 'Equal Varna'
        : `${groom.varna} ≥ ${bride.varna}`
      : `${groom.varna} < ${bride.varna}`;

  // 2. VASHYA (max 2)
  const gVashyaIdx = VASHYA_ORDER.indexOf(groom.vashya);
  const bVashyaIdx = VASHYA_ORDER.indexOf(bride.vashya);
  const vashyaScore = VASHYA_MATRIX[gVashyaIdx][bVashyaIdx];
  const vashyaDetail =
    vashyaScore === 2
      ? 'Same Vashya'
      : vashyaScore === 1
        ? 'Compatible Vashya'
        : vashyaScore === 0.5
          ? 'Partial Vashya'
          : 'Adverse Vashya';

  // 3. TARA (max 3): Bidirectional 9-fold Nakshatra count (3, 5, 7 inauspicious)
  const countGtoB =
    positiveMod(bride.nakshatraIndex - groom.nakshatraIndex, 27) + 1;
  const taraGtoB = ((countGtoB - 1) % 9) + 1;
  const countBtoG =
    positiveMod(groom.nakshatraIndex - bride.nakshatraIndex, 27) + 1;
  const taraBtoG = ((countBtoG - 1) % 9) + 1;

  const isBadTara = (t: number) => t === 3 || t === 5 || t === 7;
  const scoreGtoB = isBadTara(taraGtoB) ? 0 : 1.5;
  const scoreBtoG = isBadTara(taraBtoG) ? 0 : 1.5;
  const taraScore = scoreGtoB + scoreBtoG;
  const taraNameNtoP =
    nativeRole === 'groom' ? TARA_NAMES[taraGtoB - 1] : TARA_NAMES[taraBtoG - 1];
  const taraNamePtoN =
    nativeRole === 'groom' ? TARA_NAMES[taraBtoG - 1] : TARA_NAMES[taraGtoB - 1];
  const taraNumNtoP = nativeRole === 'groom' ? taraGtoB : taraBtoG;
  const taraNumPtoN = nativeRole === 'groom' ? taraBtoG : taraGtoB;

  // 4. YONI (max 4)
  const yoniScore = YONI_MATRIX[groom.yoniIndex][bride.yoniIndex];
  const yoniDetail =
    yoniScore === 4
      ? 'Same Yoni'
      : yoniScore === 3
        ? 'Friendly Yoni'
        : yoniScore === 2
          ? 'Neutral Yoni'
          : yoniScore === 1
            ? 'Unfriendly Yoni'
            : 'Vairi (Sworn Enemy) Yoni';

  // 5. GRAHA MAITRI (max 5)
  const { score: maitriScore, relationLabel: maitriDetail } =
    computeGrahaMaitriScore(groom.rashiLord, bride.rashiLord);

  // 6. GANA (max 6)
  let ganaScore = 0;
  if (groom.gana === bride.gana) {
    ganaScore = 6;
  } else if (groom.gana === 'Deva' && bride.gana === 'Manushya') {
    ganaScore = 6;
  } else if (groom.gana === 'Manushya' && bride.gana === 'Deva') {
    ganaScore = 5;
  } else if (groom.gana === 'Deva' && bride.gana === 'Rakshasa') {
    ganaScore = 1;
  } else if (groom.gana === 'Rakshasa' && bride.gana === 'Deva') {
    ganaScore = 1;
  } else {
    // Manushya–Rakshasa or Rakshasa–Manushya
    ganaScore = 0;
  }
  const hasGanaDosha = ganaScore === 0;
  const ganaDetail =
    ganaScore === 6
      ? 'Harmonious Gana'
      : ganaScore === 5
        ? 'Good Gana'
        : ganaScore === 1
          ? 'Low Gana Affinity'
          : 'Gana Dosha (Manushya–Rakshasa)';

  // 7. BHAKOOT (max 7)
  const signDist = positiveMod(bride.signIndex - groom.signIndex, 12) + 1;
  const revSignDist = positiveMod(groom.signIndex - bride.signIndex, 12) + 1;
  const pairLabel =
    signDist <= revSignDist
      ? `${signDist}/${revSignDist}`
      : `${revSignDist}/${signDist}`;
  const isBadBhakoot =
    signDist === 2 ||
    signDist === 12 ||
    signDist === 5 ||
    signDist === 9 ||
    signDist === 6 ||
    signDist === 8;
  const bhakootScore = isBadBhakoot ? 0 : 7;
  const hasBhakootDosha = isBadBhakoot;

  let bhakootException: string | undefined;
  if (hasBhakootDosha) {
    if (groom.rashiLord === bride.rashiLord) {
      bhakootException = `Parihara: Both signs ruled by ${groom.rashiLord} (cancels Bhakoot Dosha).`;
    } else if (maitriScore === 5) {
      bhakootException = `Parihara: Rashi lords (${groom.rashiLord} & ${bride.rashiLord}) are mutual natural friends (mitigates Bhakoot Dosha).`;
    } else if (signDist === 6 || signDist === 8) {
      const sameElementModalityNote =
        groom.signIndex % 2 !== bride.signIndex % 2
          ? 'Note: Opposite odd/even polarity (Shubha Shadashtaka partial relief).'
          : 'Severe Shadashtaka (6/8) — check Navamsha & planetary friendship.';
      bhakootException = sameElementModalityNote;
    }
  }

  const bhakootDetail = hasBhakootDosha
    ? signDist === 6 || signDist === 8
      ? `Shadashtaka (${pairLabel})`
      : signDist === 5 || signDist === 9
        ? `Navapanchama (${pairLabel})`
        : `Dwidwadasha (${pairLabel})`
    : `Auspicious (${pairLabel})`;

  // 8. NADI (max 8)
  const hasNadiDosha = groom.nadi === bride.nadi;
  const nadiScore = hasNadiDosha ? 0 : 8;
  let nadiException: string | undefined;
  if (hasNadiDosha) {
    if (
      groom.signIndex === bride.signIndex &&
      groom.nakshatraIndex !== bride.nakshatraIndex
    ) {
      nadiException =
        'Parihara (Bhinna Nakshatra): Same Rashi with different Nakshatras — classical Nadi exception.';
    } else if (
      groom.nakshatraIndex === bride.nakshatraIndex &&
      groom.pada !== bride.pada
    ) {
      nadiException =
        'Parihara (Pada-Bheda): Same Nakshatra in different Padas — classical Nadi exception.';
    } else if (
      groom.signIndex !== bride.signIndex &&
      groom.nakshatraIndex === bride.nakshatraIndex
    ) {
      nadiException =
        'Parihara (Bhinna Rashi): Same Nakshatra across different Rashis — classical Nadi exception.';
    }
  }
  const nadiDetail = hasNadiDosha
    ? `Same Nadi (${groom.nadi} Dosha)`
    : `Different Nadi (${nativePada.nadi} / ${partnerPada.nadi})`;

  const kootas: KootaItem[] = [
    {
      id: 'varna',
      label: 'Varna',
      sanskrit: 'वर्ण',
      score: varnaScore,
      maxScore: 1,
      nativeValue: nativePada.varna,
      partnerValue: partnerPada.varna,
      detail: varnaDetail,
      isDosha: varnaScore === 0,
    },
    {
      id: 'vashya',
      label: 'Vashya',
      sanskrit: 'वश्य',
      score: vashyaScore,
      maxScore: 2,
      nativeValue: nativePada.vashya,
      partnerValue: partnerPada.vashya,
      detail: vashyaDetail,
      isDosha: vashyaScore === 0,
    },
    {
      id: 'tara',
      label: 'Tara',
      sanskrit: 'तारा',
      score: taraScore,
      maxScore: 3,
      nativeValue: `#${taraNumNtoP} ${taraNameNtoP}`,
      partnerValue: `#${taraNumPtoN} ${taraNamePtoN}`,
      detail: `${taraNameNtoP} (${isBadTara(taraNumNtoP) ? '0' : '1.5'}) + ${taraNamePtoN} (${isBadTara(taraNumPtoN) ? '0' : '1.5'})`,
      isDosha: taraScore === 0,
    },
    {
      id: 'yoni',
      label: 'Yoni',
      sanskrit: 'योनि',
      score: yoniScore,
      maxScore: 4,
      nativeValue: `${nativePada.yoni} (${YONI_ENGLISH[nativePada.yoni]})`,
      partnerValue: `${partnerPada.yoni} (${YONI_ENGLISH[partnerPada.yoni]})`,
      detail: yoniDetail,
      isDosha: yoniScore === 0,
    },
    {
      id: 'maitri',
      label: 'Graha Maitri',
      sanskrit: 'ग्रहमैत्री',
      score: maitriScore,
      maxScore: 5,
      nativeValue: nativePada.rashiLord,
      partnerValue: partnerPada.rashiLord,
      detail: maitriDetail,
      isDosha: maitriScore <= 0.5,
    },
    {
      id: 'gana',
      label: 'Gana',
      sanskrit: 'गण',
      score: ganaScore,
      maxScore: 6,
      nativeValue: nativePada.gana,
      partnerValue: partnerPada.gana,
      detail: ganaDetail,
      isDosha: hasGanaDosha,
    },
    {
      id: 'bhakoot',
      label: 'Bhakoot',
      sanskrit: 'भकूट',
      score: bhakootScore,
      maxScore: 7,
      nativeValue: nativePada.signName,
      partnerValue: partnerPada.signName,
      detail: bhakootDetail,
      isDosha: hasBhakootDosha,
      exceptionNote: bhakootException,
    },
    {
      id: 'nadi',
      label: 'Nadi',
      sanskrit: 'नाड़ी',
      score: nadiScore,
      maxScore: 8,
      nativeValue: nativePada.nadi,
      partnerValue: partnerPada.nadi,
      detail: nadiDetail,
      isDosha: hasNadiDosha,
      exceptionNote: nadiException,
    },
  ];

  const totalScore = kootas.reduce((acc, k) => acc + k.score, 0);
  const byId = Object.fromEntries(kootas.map((k) => [k.id, k])) as Record<
    KootaItem['id'],
    KootaItem
  >;

  const doshaNotes: string[] = [];
  if (hasNadiDosha) {
    doshaNotes.push(
      nadiException
        ? `Nadi Dosha (${groom.nadi}) — ${nadiException}`
        : `Nadi Dosha: Both belong to ${groom.nadi} Nadi (0/8).`
    );
  }
  if (hasBhakootDosha) {
    doshaNotes.push(
      bhakootException
        ? `Bhakoot Dosha (${pairLabel}) — ${bhakootException}`
        : `Bhakoot Dosha: ${pairLabel} Rashi axis (0/7).`
    );
  }
  if (hasGanaDosha) {
    doshaNotes.push('Gana Dosha: Manushya–Rakshasa temperament mismatch (0/6).');
  }

  return {
    nativePada,
    partnerPada,
    nativeRole,
    totalScore,
    maxScore: 36,
    band: getWheelSegmentBand(totalScore, hasNadiDosha),
    verdict: getVerdictLabel(totalScore, hasNadiDosha),
    hasNadiDosha,
    hasBhakootDosha,
    hasGanaDosha,
    kootas,
    byId,
    doshaNotes,
  };
}

/**
 * Compute all 108 outer wheel segments scored live against the active Native Pada.
 */
export function computeMelapakaWheel(
  nativePadaIndex: number,
  options?: {
    nativeRole?: NativeRole;
    nativeExactLon?: number;
  }
): ReadonlyArray<MelapakaWheelSegment> {
  return PADA_TABLE_108.map((pada) => {
    const res = computeAshtakoota(nativePadaIndex, pada.padaIndex, options);
    return {
      pada,
      score: res.totalScore,
      band: res.band,
      hasNadiDosha: res.hasNadiDosha,
      hasBhakootDosha: res.hasBhakootDosha,
    };
  });
}

/**
 * Lookup Nakshatra Padas by Roman or Devanagari initial syllable (Namakshar)
 * or by Nakshatra / Rashi name.
 */
export function searchPadasBySyllable(query: string): ReadonlyArray<PadaInfo> {
  const raw = query.trim();
  if (!raw) return PADA_TABLE_108;

  const lower = raw.toLowerCase();

  // 1. Exact case-sensitive syllable match first (e.g. "Du" vs "du")
  const exactCase = PADA_TABLE_108.filter(
    (p) => p.syllable === raw || p.devanagari === raw
  );
  // 2. Exact case-insensitive / alias match
  const exactAlias = PADA_TABLE_108.filter(
    (p) =>
      !exactCase.includes(p) &&
      (p.syllable.toLowerCase() === lower || p.aliases.includes(lower))
  );
  // 3. Prefix match on syllable, aliases, Nakshatra name, or Rashi name
  const prefixMatches = PADA_TABLE_108.filter(
    (p) =>
      !exactCase.includes(p) &&
      !exactAlias.includes(p) &&
      (p.syllable.toLowerCase().startsWith(lower) ||
        p.devanagari.startsWith(raw) ||
        p.aliases.some((a) => a.startsWith(lower)) ||
        p.nakshatraName.toLowerCase().includes(lower) ||
        p.signName.toLowerCase().includes(lower))
  );

  // 4. First-character fallback for multi-character names (e.g. typing "Vikram" -> matches "vi")
  if (exactCase.length === 0 && exactAlias.length === 0 && prefixMatches.length === 0) {
    const prefixes = [
      lower.slice(0, 3),
      lower.slice(0, 2),
      lower.slice(0, 1),
      raw.slice(0, 2),
      raw.slice(0, 1),
    ].filter(Boolean);

    for (const pref of prefixes) {
      const matched = PADA_TABLE_108.filter(
        (p) =>
          p.syllable.toLowerCase() === pref ||
          p.devanagari === pref ||
          p.aliases.includes(pref)
      );
      if (matched.length > 0) return matched;
    }
  }

  return [...exactCase, ...exactAlias, ...prefixMatches];
}
