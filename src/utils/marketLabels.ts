import { Language } from '../types';

export type MarketCategoryKey =
  | 'goals'
  | 'firstHalf'
  | 'corners'
  | 'cards'
  | 'btts'
  | 'oneXTwo'
  | 'asianHandicap'
  | 'doubleChance';

interface MarketLexicon {
  over: string;
  under: string;
  goals: string;
  corners: string;
  cards: string;
  firstHalfPrefix: string;
  bttsYes: string;
  bttsNo: string;
  homeWin: string;
  awayWin: string;
  draw: string;
  categories: Record<MarketCategoryKey, string>;
}

const MARKET_LEXICON: Record<Language, MarketLexicon> = {
  bg: {
    over: 'Над',
    under: 'Под',
    goals: 'гола',
    corners: 'корнера',
    cards: 'картона',
    firstHalfPrefix: '1-во полувреме',
    bttsYes: 'Гол/Гол (Да)',
    bttsNo: 'Гол/Гол (Не)',
    homeWin: 'Победа Домакин (1)',
    awayWin: 'Победа Гост (2)',
    draw: 'Равенство (X)',
    categories: {
      goals: 'Голове',
      firstHalf: '1-во полувреме',
      corners: 'Корнери',
      cards: 'Картони',
      btts: 'Гол/Гол',
      oneXTwo: '1X2',
      asianHandicap: 'Азиатски хендикап',
      doubleChance: 'Двоен шанс',
    },
  },
  en: {
    over: 'Over',
    under: 'Under',
    goals: 'Goals',
    corners: 'Corners',
    cards: 'Cards',
    firstHalfPrefix: '1H',
    bttsYes: 'BTTS — Yes',
    bttsNo: 'BTTS — No',
    homeWin: 'Home Win (1)',
    awayWin: 'Away Win (2)',
    draw: 'Draw (X)',
    categories: {
      goals: 'Goals',
      firstHalf: '1st Half',
      corners: 'Corners',
      cards: 'Cards',
      btts: 'BTTS',
      oneXTwo: '1X2',
      asianHandicap: 'Asian Handicap',
      doubleChance: 'Double Chance',
    },
  },
  es: {
    over: 'Más de',
    under: 'Menos de',
    goals: 'goles',
    corners: 'córners',
    cards: 'tarjetas',
    firstHalfPrefix: '1ª Mitad',
    bttsYes: 'Ambos marcan (Sí)',
    bttsNo: 'Ambos marcan (No)',
    homeWin: 'Victoria Local (1)',
    awayWin: 'Victoria Visitante (2)',
    draw: 'Empate (X)',
    categories: {
      goals: 'Goles',
      firstHalf: '1ª Mitad',
      corners: 'Córners',
      cards: 'Tarjetas',
      btts: 'Ambos marcan',
      oneXTwo: '1X2',
      asianHandicap: 'Hándicap Asiático',
      doubleChance: 'Doble oportunidad',
    },
  },
  de: {
    over: 'Über',
    under: 'Unter',
    goals: 'Tore',
    corners: 'Ecken',
    cards: 'Karten',
    firstHalfPrefix: '1. HZ',
    bttsYes: 'Beide treffen (Ja)',
    bttsNo: 'Beide treffen (Nein)',
    homeWin: 'Heimsieg (1)',
    awayWin: 'Auswärtssieg (2)',
    draw: 'Unentschieden (X)',
    categories: {
      goals: 'Tore',
      firstHalf: '1. Halbzeit',
      corners: 'Ecken',
      cards: 'Karten',
      btts: 'Beide treffen',
      oneXTwo: '1X2',
      asianHandicap: 'Asian Handicap',
      doubleChance: 'Doppelte Chance',
    },
  },
  it: {
    over: 'Over',
    under: 'Under',
    goals: 'Gol',
    corners: 'Corner',
    cards: 'Cartellini',
    firstHalfPrefix: '1° Tempo',
    bttsYes: 'Gol/Gol (Sì)',
    bttsNo: 'No Gol',
    homeWin: 'Vittoria Casa (1)',
    awayWin: 'Vittoria Ospite (2)',
    draw: 'Pareggio (X)',
    categories: {
      goals: 'Gol',
      firstHalf: '1° Tempo',
      corners: 'Corner',
      cards: 'Cartellini',
      btts: 'Gol/Gol',
      oneXTwo: '1X2',
      asianHandicap: 'Handicap Asiatico',
      doubleChance: 'Doppia Chance',
    },
  },
  pt: {
    over: 'Mais de',
    under: 'Menos de',
    goals: 'gols',
    corners: 'escanteios',
    cards: 'cartões',
    firstHalfPrefix: '1º Tempo',
    bttsYes: 'Ambas marcam (Sim)',
    bttsNo: 'Ambas marcam (Não)',
    homeWin: 'Vitória Casa (1)',
    awayWin: 'Vitória Fora (2)',
    draw: 'Empate (X)',
    categories: {
      goals: 'Gols',
      firstHalf: '1º Tempo',
      corners: 'Escanteios',
      cards: 'Cartões',
      btts: 'Ambas marcam',
      oneXTwo: '1X2',
      asianHandicap: 'Handicap Asiático',
      doubleChance: 'Dupla Chance',
    },
  },
  fr: {
    over: 'Plus de',
    under: 'Moins de',
    goals: 'buts',
    corners: 'corners',
    cards: 'cartons',
    firstHalfPrefix: '1ère MT',
    bttsYes: 'Les 2 marquent (Oui)',
    bttsNo: 'Les 2 marquent (Non)',
    homeWin: 'Victoire Domicile (1)',
    awayWin: 'Victoire Extérieur (2)',
    draw: 'Match Nul (X)',
    categories: {
      goals: 'Buts',
      firstHalf: '1ère Mi-temps',
      corners: 'Corners',
      cards: 'Cartons',
      btts: 'Les 2 marquent',
      oneXTwo: '1X2',
      asianHandicap: 'Handicap Asiatique',
      doubleChance: 'Double Chance',
    },
  },
  tr: {
    over: 'Üst',
    under: 'Alt',
    goals: 'Gol',
    corners: 'Korner',
    cards: 'Kart',
    firstHalfPrefix: '1. Yarı',
    bttsYes: 'KG Var',
    bttsNo: 'KG Yok',
    homeWin: 'Ev Sahibi (1)',
    awayWin: 'Deplasman (2)',
    draw: 'Beraberlik (X)',
    categories: {
      goals: 'Goller',
      firstHalf: '1. Yarı',
      corners: 'Kornerler',
      cards: 'Kartlar',
      btts: 'KG Var/Yok',
      oneXTwo: '1X2',
      asianHandicap: 'Asya Handikap',
      doubleChance: 'Çifte Şans',
    },
  },
  pl: {
    over: 'Powyżej',
    under: 'Poniżej',
    goals: 'goli',
    corners: 'rożnych',
    cards: 'kartek',
    firstHalfPrefix: '1. Połowa',
    bttsYes: 'BTTS — Tak',
    bttsNo: 'BTTS — Nie',
    homeWin: 'Wygrana Gospodarzy (1)',
    awayWin: 'Wygrana Gości (2)',
    draw: 'Remis (X)',
    categories: {
      goals: 'Gole',
      firstHalf: '1. Połowa',
      corners: 'Rzuty rożne',
      cards: 'Kartki',
      btts: 'BTTS',
      oneXTwo: '1X2',
      asianHandicap: 'Handicap Azjatycki',
      doubleChance: 'Podwójna szansa',
    },
  },
  el: {
    over: 'Over',
    under: 'Under',
    goals: 'Γκολ',
    corners: 'Κόρνερ',
    cards: 'Κάρτες',
    firstHalfPrefix: '1ο Ημ.',
    bttsYes: 'Goal/Goal (Ναι)',
    bttsNo: 'No Goal',
    homeWin: 'Νίκη Γηπεδούχου (1)',
    awayWin: 'Νίκη Φιλοξενούμενου (2)',
    draw: 'Ισοπαλία (X)',
    categories: {
      goals: 'Γκολ',
      firstHalf: '1ο Ημίχρονο',
      corners: 'Κόρνερ',
      cards: 'Κάρτες',
      btts: 'Goal/Goal',
      oneXTwo: '1X2',
      asianHandicap: 'Ασιατικό Χάντικαπ',
      doubleChance: 'Διπλή Ευκαιρία',
    },
  },
  ro: {
    over: 'Peste',
    under: 'Sub',
    goals: 'goluri',
    corners: 'cornere',
    cards: 'cartonașe',
    firstHalfPrefix: 'Repriza 1',
    bttsYes: 'Ambele marchează (Da)',
    bttsNo: 'Ambele marchează (Nu)',
    homeWin: 'Victorie Gazde (1)',
    awayWin: 'Victorie Oaspeți (2)',
    draw: 'Egal (X)',
    categories: {
      goals: 'Goluri',
      firstHalf: 'Repriza 1',
      corners: 'Cornere',
      cards: 'Cartonașe',
      btts: 'GG',
      oneXTwo: '1X2',
      asianHandicap: 'Handicap Asiatic',
      doubleChance: 'Șansă Dublă',
    },
  },
  ru: {
    over: 'Тотал больше',
    under: 'Тотал меньше',
    goals: 'голов',
    corners: 'угловых',
    cards: 'карточек',
    firstHalfPrefix: '1-й тайм',
    bttsYes: 'Обе забьют (Да)',
    bttsNo: 'Обе забьют (Нет)',
    homeWin: 'Победа хозяев (1)',
    awayWin: 'Победа гостей (2)',
    draw: 'Ничья (X)',
    categories: {
      goals: 'Голы',
      firstHalf: '1-й тайм',
      corners: 'Угловые',
      cards: 'Карточки',
      btts: 'Обе забьют',
      oneXTwo: '1X2',
      asianHandicap: 'Азиатская фора',
      doubleChance: 'Двойной шанс',
    },
  },
};

function parseLineNumber(digits: string): string {
  const clean = digits.replace(',', '.').trim();
  if (clean.includes('.')) return clean;
  if (/^\d{2,3}$/.test(clean) && clean.endsWith('5')) {
    return `${clean.slice(0, -1)}.5`;
  }
  if (/^\d{2,3}$/.test(clean) && clean.endsWith('0')) {
    return `${clean.slice(0, -1)}.0`;
  }
  return clean;
}

function formatThresholdPhrase(
  dir: 'over' | 'under',
  line: string,
  unit: 'goals' | 'corners' | 'cards',
  lang: Language,
  isFirstHalf = false
): string {
  const lex = MARKET_LEXICON[lang] || MARKET_LEXICON.en;
  const dirWord = dir === 'over' ? lex.over : lex.under;
  const unitWord = lex[unit];

  // Turkish places line before Üst/Alt naturally: "10.5 Üst Korner" / "1. Yarı 0.5 Alt Gol"
  if (lang === 'tr') {
    const core = `${line} ${dirWord} ${unitWord}`;
    return isFirstHalf ? `${lex.firstHalfPrefix} ${core}` : core;
  }

  // Bulgarian natural singular for 0.5 goals: "Под 0.5 гола" / "Над 0.5 гола" (already "гола" in lex.goals)
  const core = `${dirWord} ${line} ${unitWord}`;
  return isFirstHalf ? `${lex.firstHalfPrefix} ${core}` : core;
}

export function detectMarketCategory(rawKeyOrMarket: string | undefined | null): MarketCategoryKey {
  const raw = String(rawKeyOrMarket || '').trim();
  const lower = raw.toLowerCase();
  const compact = lower.replace(/[\s._-]+/g, '');

  if (
    compact.startsWith('corners') ||
    compact.includes('corner') ||
    lower.includes('корнер') ||
    lower.includes('córner') ||
    lower.includes('ecken') ||
    lower.includes('escanteio') ||
    lower.includes('rożn') ||
    lower.includes('κόρνερ') ||
    lower.includes('углов')
  ) {
    return 'corners';
  }

  if (
    compact.startsWith('cards') ||
    compact.includes('card') ||
    lower.includes('картон') ||
    lower.includes('tarjet') ||
    lower.includes('karten') ||
    lower.includes('cartellin') ||
    lower.includes('cartõ') ||
    lower.includes('carton') ||
    lower.includes('kartk') ||
    lower.includes('κάρτ') ||
    lower.includes('карточ')
  ) {
    return 'cards';
  }

  if (
    /^fh(over|under|o|u)\d/.test(compact) ||
    /^1h(over|under|o|u)?/.test(compact) ||
    lower.includes('1st half') ||
    lower.includes('first half') ||
    lower.includes('1-во пол') ||
    lower.includes('1ª mitad') ||
    lower.includes('1. hz') ||
    lower.includes('1° tempo') ||
    lower.includes('1º tempo') ||
    lower.includes('1ère mt') ||
    lower.includes('1. yarı') ||
    lower.includes('1. połowa') ||
    lower.includes('1ο ημ') ||
    lower.includes('repriza 1') ||
    lower.includes('1-й тайм')
  ) {
    return 'firstHalf';
  }

  if (
    compact.includes('btts') ||
    lower.includes('гол/гол') ||
    lower.includes('both teams') ||
    lower.includes('ambos marcan') ||
    lower.includes('beide treffen') ||
    lower.includes('ambas marcam') ||
    lower.includes('les 2 marquent') ||
    lower.includes('kg var') ||
    lower.includes('goal/goal') ||
    lower.includes('обе забьют')
  ) {
    return 'btts';
  }

  if (
    compact.startsWith('ah') ||
    lower.includes('handicap') ||
    lower.includes('хендикап') ||
    lower.includes('hándicap') ||
    lower.includes('фора') ||
    /[+-]\d+\.(0|25|5|75)\b/.test(lower)
  ) {
    return 'asianHandicap';
  }

  if (
    compact === 'dc1x' ||
    compact === 'dc12' ||
    compact === 'dcx2' ||
    compact === '1x' ||
    compact === 'x2' ||
    lower.includes('double chance') ||
    lower.includes('двоен шанс')
  ) {
    return 'doubleChance';
  }

  if (
    /^(over|under|o|u)\d/.test(compact) ||
    compact.startsWith('goalsou') ||
    lower.includes('over ') ||
    lower.includes('under ') ||
    lower.includes('над ') ||
    lower.includes('под ') ||
    lower.includes('goals') ||
    lower.includes('гола')
  ) {
    return 'goals';
  }

  return 'oneXTwo';
}

export function getMarketCategoryLabel(
  rawKeyOrMarket: string | undefined | null,
  lang: Language = 'en'
): string {
  const lex = MARKET_LEXICON[lang] || MARKET_LEXICON.en;
  const cat = detectMarketCategory(rawKeyOrMarket);
  return lex.categories[cat];
}

/**
 * Converts internal camelCase / dot-notation market keys (e.g. fhUnder05, cornersOver105,
 * cornersUnder85, cardsUnder35, cardsUnder45, under15, over25, bttsYes, homeWin) or
 * standard English market strings into clean, human-readable localized labels in all 12 languages.
 */
export function formatMarketLabel(
  rawKey: string | undefined | null,
  lang: Language = 'en'
): string {
  const raw = String(rawKey || '').trim();
  if (!raw) return '1X2';

  const lex = MARKET_LEXICON[lang] || MARKET_LEXICON.en;
  const compact = raw.toLowerCase().replace(/[\s._-]+/g, '');

  // 1. First Half Goals (fhUnder05, fhOver05, fh.u05, 1hOver05, 1st Half Over 0.5 Goals, etc.)
  const fhCamelMatch = compact.match(/^(?:fh|1h|firsthalf)(over|under|o|u)(\d+(?:\.\d+)?)(?:goals?)?$/);
  if (fhCamelMatch) {
    const dir = fhCamelMatch[1].startsWith('o') ? 'over' : 'under';
    const line = parseLineNumber(fhCamelMatch[2]);
    return formatThresholdPhrase(dir, line, 'goals', lang, true);
  }
  const fhPhraseMatch = raw.match(
    /^(?:1h|1st\s*half|first\s*half|1-во\s*пол\.?)\s*[—\-:]?\s*(over|under|над|под)\s*(\d+(?:\.\d+)?)(?:\s*(?:goals?|гола))?$/i
  );
  if (fhPhraseMatch) {
    const dir = /^(over|над)$/i.test(fhPhraseMatch[1]) ? 'over' : 'under';
    const line = parseLineNumber(fhPhraseMatch[2]);
    return formatThresholdPhrase(dir, line, 'goals', lang, true);
  }

  // 2. Corners (cornersOver105, cornersUnder85, corners.o95, Over 10.5 Corners, Corners Over 9.5)
  const cornersCamelMatch = compact.match(/^corners?(over|under|o|u)(\d+(?:\.\d+)?)$/);
  if (cornersCamelMatch) {
    const dir = cornersCamelMatch[1].startsWith('o') ? 'over' : 'under';
    const line = parseLineNumber(cornersCamelMatch[2]);
    return formatThresholdPhrase(dir, line, 'corners', lang, false);
  }
  const cornersPhraseMatch =
    raw.match(/^(over|under|над|под)\s*(\d+(?:\.\d+)?)\s*(?:corners?|корнер[аи]?)$/i) ||
    raw.match(/^(?:corners?|корнер[аи]?)\s*(over|under|над|под)\s*(\d+(?:\.\d+)?)$/i);
  if (cornersPhraseMatch) {
    const dir = /^(over|над)$/i.test(cornersPhraseMatch[1]) ? 'over' : 'under';
    const line = parseLineNumber(cornersPhraseMatch[2]);
    return formatThresholdPhrase(dir, line, 'corners', lang, false);
  }

  // 3. Cards (cardsUnder35, cardsUnder45, cardsOver45, cards.u35, Over 4.5 Cards, Cards Under 3.5)
  const cardsCamelMatch = compact.match(/^cards?(over|under|o|u)(\d+(?:\.\d+)?)$/);
  if (cardsCamelMatch) {
    const dir = cardsCamelMatch[1].startsWith('o') ? 'over' : 'under';
    const line = parseLineNumber(cardsCamelMatch[2]);
    return formatThresholdPhrase(dir, line, 'cards', lang, false);
  }
  const cardsPhraseMatch =
    raw.match(/^(over|under|над|под)\s*(\d+(?:\.\d+)?)\s*(?:cards?|картон[аи]?)$/i) ||
    raw.match(/^(?:cards?|картон[аи]?)\s*(over|under|над|под)\s*(\d+(?:\.\d+)?)$/i);
  if (cardsPhraseMatch) {
    const dir = /^(over|над)$/i.test(cardsPhraseMatch[1]) ? 'over' : 'under';
    const line = parseLineNumber(cardsPhraseMatch[2]);
    return formatThresholdPhrase(dir, line, 'cards', lang, false);
  }

  // 4. Full-Time Goals Over/Under (under15, over25, goalsou.over25, Over 2.5 Goals, Under 1.5)
  const goalsCamelMatch = compact.match(/^(?:goalsou|goals|ft)?(over|under|o|u)(\d+(?:\.\d+)?)(?:goals?)?$/);
  if (goalsCamelMatch) {
    const dir = goalsCamelMatch[1].startsWith('o') ? 'over' : 'under';
    const line = parseLineNumber(goalsCamelMatch[2]);
    return formatThresholdPhrase(dir, line, 'goals', lang, false);
  }
  const goalsPhraseMatch = raw.match(/^(over|under|над|под)\s*(\d+(?:\.\d+)?)\s*(?:goals?|гол[аове]*)?$/i);
  if (goalsPhraseMatch) {
    const dir = /^(over|над)$/i.test(goalsPhraseMatch[1]) ? 'over' : 'under';
    const line = parseLineNumber(goalsPhraseMatch[2]);
    return formatThresholdPhrase(dir, line, 'goals', lang, false);
  }

  // 5. BTTS
  if (
    compact === 'btts' ||
    compact === 'bttsyes' ||
    compact === 'gg' ||
    /^btts\s*[—\-]?\s*yes$/i.test(raw) ||
    /^гол\/гол\s*\(?да\)?$/i.test(raw)
  ) {
    return lex.bttsYes;
  }
  if (
    compact === 'bttsno' ||
    compact === 'ng' ||
    /^btts\s*[—\-]?\s*no$/i.test(raw) ||
    /^гол\/гол\s*\(?не\)?$/i.test(raw)
  ) {
    return lex.bttsNo;
  }

  // 6. 1X2 & Double Chance
  if (compact === 'homewin' || compact === 'ft1x2home' || compact === '1home' || compact === '1(home)') {
    return lex.homeWin;
  }
  if (compact === 'awaywin' || compact === 'ft1x2away' || compact === '2away' || compact === '2(away)') {
    return lex.awayWin;
  }
  if (compact === 'draw' || compact === 'ft1x2draw' || compact === 'drawx' || compact === 'xdraw') {
    return lex.draw;
  }
  if (compact === 'dc1x') return '1X';
  if (compact === 'dc12') return '12';
  if (compact === 'dcx2') return 'X2';

  // Keep already-human team picks (e.g. "Newcastle United (1)", "Man City -2.0") untouched
  return raw;
}
