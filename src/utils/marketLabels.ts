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
  fhHome: string;
  fhDraw: string;
  fhAway: string;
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
    fhHome: '1-во полувреме Домакин (1)',
    fhDraw: '1-во полувреме Равен (X)',
    fhAway: '1-во полувреме Гост (2)',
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
    fhHome: '1H Home Win (1)',
    fhDraw: '1H Draw (X)',
    fhAway: '1H Away Win (2)',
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
    fhHome: '1ª Mitad Local (1)',
    fhDraw: '1ª Mitad Empate (X)',
    fhAway: '1ª Mitad Visitante (2)',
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
    fhHome: '1. HZ Heimsieg (1)',
    fhDraw: '1. HZ Remis (X)',
    fhAway: '1. HZ Auswärtssieg (2)',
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
    fhHome: '1° Tempo Casa (1)',
    fhDraw: '1° Tempo Pareggio (X)',
    fhAway: '1° Tempo Ospite (2)',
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
    fhHome: '1º Tempo Casa (1)',
    fhDraw: '1º Tempo Empate (X)',
    fhAway: '1º Tempo Fora (2)',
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
    fhHome: '1ère MT Domicile (1)',
    fhDraw: '1ère MT Match Nul (X)',
    fhAway: '1ère MT Extérieur (2)',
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
    fhHome: '1. Yarı Ev Sahibi (1)',
    fhDraw: '1. Yarı Beraberlik (X)',
    fhAway: '1. Yarı Deplasman (2)',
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
    fhHome: '1. Połowa Gospodarze (1)',
    fhDraw: '1. Połowa Remis (X)',
    fhAway: '1. Połowa Goście (2)',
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
    fhHome: '1ο Ημ. Γηπεδούχος (1)',
    fhDraw: '1ο Ημ. Ισοπαλία (X)',
    fhAway: '1ο Ημ. Φιλοξενούμενος (2)',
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
    fhHome: 'Repriza 1 Gazde (1)',
    fhDraw: 'Repriza 1 Egal (X)',
    fhAway: 'Repriza 1 Oaspeți (2)',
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
    fhHome: '1-й тайм Хозяева (1)',
    fhDraw: '1-й тайм Ничья (X)',
    fhAway: '1-й тайм Гости (2)',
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
    /^fh(home|draw|away|1|x|2|win|btts)/.test(compact) ||
    /^1h(over|under|o|u|home|draw|away|1|x|2)?/.test(compact) ||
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

  // 1a. First Half 1X2 (fhHome, fhDraw, fhAway, fh.home, 1hHome, etc.)
  if (
    compact === 'fhhome' ||
    compact === 'fhhomewin' ||
    compact === '1hhome' ||
    compact === '1hhomewin' ||
    compact === 'firsthalfhome' ||
    compact === 'fh1' ||
    compact === '1h1'
  ) {
    return lex.fhHome;
  }
  if (
    compact === 'fhdraw' ||
    compact === '1hdraw' ||
    compact === 'firsthalfdraw' ||
    compact === 'fhx' ||
    compact === '1hx'
  ) {
    return lex.fhDraw;
  }
  if (
    compact === 'fhaway' ||
    compact === 'fhawaywin' ||
    compact === '1haway' ||
    compact === '1hawaywin' ||
    compact === 'firsthalfaway' ||
    compact === 'fh2' ||
    compact === '1h2'
  ) {
    return lex.fhAway;
  }

  // 1b. First Half Goals (fhUnder05, fhOver05, fh.u05, 1hOver05, 1st Half Over 0.5 Goals, etc.)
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

  // Keep already-human team picks / phrases containing spaces (e.g. "Newcastle United (1)", "Man City -2.0") untouched
  if (/\s/.test(raw)) {
    return raw;
  }

  // Automatic human-readable fallback so NO internal camelCase / dot / snake_case key ever appears raw
  const looksLikeInternalKey =
    /[a-z][A-Z]/.test(raw) ||
    /[._-]/.test(raw) ||
    /^[a-z]+\d+$/.test(raw);

  if (looksLikeInternalKey) {
    const tokens = raw
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/([a-zA-Z])(\d)/g, '$1 $2')
      .replace(/(\d)([a-zA-Z])/g, '$1 $2')
      .replace(/[._-]+/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    const mapped = tokens.map((tok) => {
      const lowerTok = tok.toLowerCase();
      if (lowerTok === 'fh' || lowerTok === '1h') return lex.firstHalfPrefix;
      if (lowerTok === 'sh' || lowerTok === '2h') return '2H';
      if (lowerTok === 'ht') return 'HT';
      if (lowerTok === 'ft') return 'FT';
      if (lowerTok === 'dc') return lex.categories.doubleChance;
      if (lowerTok === 'ah') return lex.categories.asianHandicap;
      if (lowerTok === 'btts') return lex.categories.btts;
      if (lowerTok === 'over' || lowerTok === 'o') return lex.over;
      if (lowerTok === 'under' || lowerTok === 'u') return lex.under;
      if (lowerTok === 'goals' || lowerTok === 'goal') return lex.goals;
      if (lowerTok === 'corners' || lowerTok === 'corner') return lex.corners;
      if (lowerTok === 'cards' || lowerTok === 'card') return lex.cards;
      if (lowerTok === 'home') return lex.homeWin;
      if (lowerTok === 'away') return lex.awayWin;
      if (lowerTok === 'draw') return lex.draw;
      if (/^\d{2,3}$/.test(tok) && (tok.endsWith('5') || tok.endsWith('0'))) {
        return parseLineNumber(tok);
      }
      return tok.charAt(0).toUpperCase() + tok.slice(1);
    });

    return mapped.join(' ');
  }

  return raw;
}
