import React, { useEffect, useState, useMemo } from 'react';
import { ActiveTab, Language, Match, SelectedTeamTarget } from '../types';
import {
  TeamBadge,
  LeagueBadge,
  openTeamProfile,
  openPlayerProfile,
  openCompetitionLeague,
  registerMatchLogos,
} from './TeamBadge';

interface TeamIntelVenue {
  id: number | null;
  name: string;
  city: string | null;
  address: string | null;
  capacity: number | null;
  surface: string | null;
  image: string | null;
}

interface TeamIntelCoach {
  id: number;
  name: string;
  age: number | null;
  nationality: string | null;
  photo: string;
}

interface TeamPlayerStats {
  id: number;
  name: string;
  age: number | null;
  nationality: string | null;
  height: string | null;
  weight: string | null;
  injured: boolean;
  photo: string;
  position: string;
  number: number | null;
  appearances: number;
  lineups: number;
  minutes: number;
  rating: number | null;
  goals: number;
  assists: number;
  conceded: number;
  saves: number;
  shotsTotal: number;
  shotsOn: number;
  shotsOff: number;
  passesTotal: number;
  passesKey: number;
  passesAccuracy: number | null;
  tacklesTotal: number;
  blocks: number;
  interceptions: number;
  duelsTotal: number;
  duelsWon: number;
  dribblesAttempts: number;
  dribblesSuccess: number;
  foulsDrawn: number;
  foulsCommitted: number;
  yellowCards: number;
  yellowRedCards: number;
  redCards: number;
  penaltiesWon: number;
  penaltiesCommitted: number;
  penaltiesScored: number;
  penaltiesMissed: number;
  penaltiesSaved: number;
}

interface TeamIntelPlayer {
  id: number;
  name: string;
  age: number | null;
  number: number | null;
  position: string;
  photo: string;
  nationality?: string | null;
  height?: string | null;
  weight?: string | null;
  injured?: boolean;
  stats?: TeamPlayerStats | null;
}

interface TeamStandingSplit {
  p: number;
  w: number;
  d: number;
  l: number;
  gf: number;
  ga: number;
}

interface TeamStandingRow {
  rank: number;
  teamId?: number;
  club: string;
  clubLogo?: string;
  description?: string | null;
  p: number;
  w: number;
  d: number;
  l: number;
  gf: number;
  ga: number;
  gd: string;
  pts: number;
  form: ('W' | 'D' | 'L')[];
  home?: TeamStandingSplit;
  away?: TeamStandingSplit;
}

interface TeamFixtureItem {
  fixtureId: string;
  timestamp: number;
  date: string;
  time: string;
  status: 'LIVE' | 'FINISHED' | 'SCHEDULED';
  minute?: number;
  leagueId?: number;
  league: string;
  leagueLogo?: string;
  round?: string;
  homeTeamId?: number;
  homeTeam: string;
  homeLogo?: string;
  awayTeamId?: number;
  awayTeam: string;
  awayLogo?: string;
  homeScore: number;
  awayScore: number;
  isHome: boolean;
  result?: 'W' | 'D' | 'L';
}

interface RealStatsSummary {
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  avgGoalsFor: number;
  avgGoalsAgainst: number;
  sampleMatchesCount: number;
  cleanSheets: number;
  failedToScore: number;
  bttsCount: number;
  over25Count: number;
  bttsPercent: number | null;
  over25Percent: number | null;
  cleanSheetPercent: number | null;
}

interface MinuteStatBucket {
  period: string;
  total: number;
  percentage: string | null;
}

interface FormationStatItem {
  formation: string;
  played: number;
}

interface DetailedTeamStats {
  played: number;
  wins: number;
  draws: number;
  losses: number;
  points: number;
  rank: number | null;
  goalsFor: number;
  goalsForHome: number;
  goalsForAway: number;
  avgGoalsFor: number;
  goalsAgainst: number;
  goalsAgainstHome: number;
  goalsAgainstAway: number;
  avgGoalsAgainst: number;
  cleanSheets: number;
  cleanSheetsHome: number;
  cleanSheetsAway: number;
  failedToScore: number;
  penaltiesScored: number;
  penaltiesMissed: number;
  penaltiesTotal: number;
  biggestStreakWins: number;
  biggestStreakDraws: number;
  biggestStreakLoses: number;
  biggestWinHome: string | null;
  biggestWinAway: string | null;
  goalsForByMinute: MinuteStatBucket[];
  goalsAgainstByMinute: MinuteStatBucket[];
  formations: FormationStatItem[];
  fxStatsSampleCount: number;
  xgMatchesCount: number;
  xgForTotal: number | null;
  avgXgFor: number | null;
  xgAgainstTotal: number | null;
  avgXgAgainst: number | null;
  shotsTotal: number;
  avgShotsTotal: number | null;
  shotsOnTarget: number;
  avgShotsOnTarget: number | null;
  shotsOffTarget: number;
  avgShotsOffTarget: number | null;
  shotsBlocked: number;
  avgShotsBlocked: number | null;
  shotsInsideBox: number;
  avgShotsInsideBox: number | null;
  shotsOutsideBox: number;
  avgShotsOutsideBox: number | null;
  shotAccuracyPct: number | null;
  cornersFor: number;
  avgCornersFor: number | null;
  cornersAgainst: number;
  avgCornersAgainst: number | null;
  foulsCommitted: number;
  avgFoulsCommitted: number | null;
  offsides: number;
  avgOffsides: number | null;
  avgPossessionPct: number | null;
  goalkeeperSaves: number;
  avgGoalkeeperSaves: number | null;
  goalsPrevented: number | null;
  passesTotal: number;
  avgPassesTotal: number | null;
  passesAccurate: number;
  avgPassesAccurate: number | null;
  avgPassesAccuracyPct: number | null;
  yellowCardsTotal: number;
  avgYellowCards: number | null;
  redCardsTotal: number;
  yellowByMinute: MinuteStatBucket[];
  redByMinute: MinuteStatBucket[];
}

interface TeamIntelResponse {
  configured: boolean;
  found: boolean;
  team?: {
    id: number;
    name: string;
    code: string | null;
    country: string | null;
    founded: number | null;
    national: boolean;
    logo: string;
  };
  league?: {
    id: number | null;
    name: string;
    country: string | null;
    logo: string | null;
    seasonLabel: string;
  } | null;
  venue?: TeamIntelVenue | null;
  coach?: TeamIntelCoach | null;
  squad?: TeamIntelPlayer[];
  standings?: TeamStandingRow[];
  teamStanding?: TeamStandingRow | null;
  recentMatches?: TeamFixtureItem[];
  upcomingMatches?: TeamFixtureItem[];
  realStatsSummary?: RealStatsSummary | null;
  detailedTeamStats?: DetailedTeamStats | null;
}

const isPositiveStat = (val: unknown): boolean => {
  if (val === null || val === undefined || val === '') return false;
  const n = Number(val);
  return Number.isFinite(n) && n > 0;
};

interface PastFixtureModalIntel {
  found?: boolean;
  date?: string;
  league?: string;
  leagueRound?: string | null;
  homeTeam?: string;
  awayTeam?: string;
  homeLogo?: string;
  awayLogo?: string;
  homeScore?: number;
  awayScore?: number;
  halftimeScore?: string;
  venue?: string | null;
  referee?: string | null;
  hasRealStats?: boolean;
  stats?: {
    possessionHome: number;
    possessionAway: number;
    shotsHome: number;
    shotsAway: number;
    shotsOnTargetHome: number;
    shotsOnTargetAway: number;
    cornersHome: number;
    cornersAway: number;
    yellowCardsHome: number;
    yellowCardsAway: number;
  } | null;
  events?: Array<{
    min: string;
    team: 'home' | 'away';
    icon: string;
    title: string;
    sub: string;
    highlight?: boolean;
  }>;
}

interface TeamDetailPageProps {
  language: Language;
  target: SelectedTeamTarget;
  allMatches: Match[];
  onBack: () => void;
  onSelectMatch: (match: Match) => void;
  setActiveTab: (tab: ActiveTab) => void;
}

interface TeamI18n {
  tabOverview: string;
  tabStandings: string;
  tabSquad: string;
  tabMatches: string;
  posGK: string;
  posDF: string;
  posMF: string;
  posFW: string;
  clickMatchDetails: string;
  thClub: string;
  thForm: string;
  selectedBadge: string;
  home: string;
  back: string;
  founded: string;
  seats: string;
  coach: string;
  last5Matches: string;
  playedWdl: string;
  goalsDiff: string;
  avg: string;
  over25Goals: string;
  matchesUnit: string;
  bttsRate: string;
  cleanSheets: string;
  loadingClub: string;
  recentOfficialMatches: string;
  clickMatchOrTeamHint: string;
  allMatchesLink: string;
  upcomingScheduled: string;
  officialScheduleSub: string;
  leagueStandingsTitle: string;
  viewFullTable: string;
  homeAwayTitle: string;
  homeRecord: string;
  awayRecord: string;
  goalsLabel: string;
  clubStadium: string;
  capacityLabel: string;
  officialClubSquad: string;
  registeredPlayersSub: string;
  viewAllPlayers: string;
  yearsShort: string;
  fullStandingsTitle: string;
  clickAnyTeamSub: string;
  filterOverall: string;
  filterHome: string;
  filterAway: string;
  headCoachLabel: string;
  searchPlayerPlaceholder: string;
  filterAll: string;
  filterGK: string;
  filterDEF: string;
  filterMID: string;
  filterATT: string;
  yearsOld: string;
  recentFinishedTitle: string;
  upcomingFixturesTitle: string;
  finalScore: string;
  loadingTimeline: string;
  possession: string;
  shotsOnTarget: string;
  corners: string;
  yellowCards: string;
}

const TEAM_DICT: Record<Language, TeamI18n> = {
  bg: {
    tabOverview: 'Преглед на отбора',
    tabStandings: 'Класиране',
    tabSquad: 'Играчи & Състав',
    tabMatches: 'Мачове',
    posGK: 'Вратар',
    posDF: 'Защитник',
    posMF: 'Полузащитник',
    posFW: 'Нападател',
    clickMatchDetails: 'Кликни за детайли от мача ↗',
    thClub: 'Отбор',
    thForm: 'Форма',
    selectedBadge: 'ИЗБРАН',
    home: 'Начало',
    back: '← Назад',
    founded: 'Основан:',
    seats: 'места',
    coach: 'Треньор:',
    last5Matches: 'Последни 5 мача:',
    playedWdl: 'Мачове (W-D-L)',
    goalsDiff: 'Голова разлика',
    avg: 'ср.',
    over25Goals: 'Над 2.5 Гола',
    matchesUnit: 'мача',
    bttsRate: 'Гол/Гол (BTTS)',
    cleanSheets: 'Сухи мрежи:',
    loadingClub: 'Зареждане на официален профил за',
    recentOfficialMatches: 'Последни официални мачове',
    clickMatchOrTeamHint: 'Кликни на мач за хронология или върху отбор за неговия профил',
    allMatchesLink: 'Всички мачове ›',
    upcomingScheduled: 'Предстоящи мачове по програма',
    officialScheduleSub: 'Официална програма по кръгове и турнири',
    leagueStandingsTitle: 'Позиция в класирането',
    viewFullTable: 'Виж пълното класиране ›',
    homeAwayTitle: 'Представяне Домакин vs Гост (Официална статистика)',
    homeRecord: 'Като Домакин',
    awayRecord: 'Като Гост',
    goalsLabel: 'Голове:',
    clubStadium: 'Стадион на клуба',
    capacityLabel: 'Капацитет:',
    officialClubSquad: 'Официален състав на отбора',
    registeredPlayersSub: 'Картотекирани играчи за текущия сезон (кликни на играч за пълна статистика)',
    viewAllPlayers: 'Виж всички играчи ›',
    yearsShort: 'г.',
    fullStandingsTitle: 'Пълно класиране',
    clickAnyTeamSub: 'Кликни върху който и да е отбор в таблицата, за да отвориш неговата страница',
    filterOverall: 'Общо',
    filterHome: 'Домакин',
    filterAway: 'Гост',
    headCoachLabel: 'Старши треньор:',
    searchPlayerPlaceholder: 'Търси играч или номер...',
    filterAll: 'Всички',
    filterGK: 'Вратари',
    filterDEF: 'Защитници',
    filterMID: 'Халфове',
    filterATT: 'Нападатели',
    yearsOld: 'години',
    recentFinishedTitle: 'Последни изиграни срещи',
    upcomingFixturesTitle: 'Предстоящи мачове',
    finalScore: 'КРАЕН РЕЗУЛТАТ',
    loadingTimeline: 'Зареждане на официална хронология на мача...',
    possession: 'Владеене',
    shotsOnTarget: 'Удари (Точни)',
    corners: 'Корнери',
    yellowCards: 'Жълти картони',
  },
  en: {
    tabOverview: 'Club Overview',
    tabStandings: 'Standings',
    tabSquad: 'Squad & Players',
    tabMatches: 'Matches',
    posGK: 'Goalkeeper',
    posDF: 'Defender',
    posMF: 'Midfielder',
    posFW: 'Forward',
    clickMatchDetails: 'Click for match details ↗',
    thClub: 'Club',
    thForm: 'Form',
    selectedBadge: 'SELECTED',
    home: 'Home',
    back: '← Back',
    founded: 'Founded:',
    seats: 'seats',
    coach: 'Coach:',
    last5Matches: 'Last 5 matches:',
    playedWdl: 'Played (W-D-L)',
    goalsDiff: 'Goals (GF:GA)',
    avg: 'avg',
    over25Goals: 'Over 2.5 Goals',
    matchesUnit: 'matches',
    bttsRate: 'BTTS Rate',
    cleanSheets: 'Clean sheets:',
    loadingClub: 'Loading official profile for',
    recentOfficialMatches: 'Recent Official Matches',
    clickMatchOrTeamHint: 'Click a match for timeline or a team name for its profile',
    allMatchesLink: 'All matches ›',
    upcomingScheduled: 'Upcoming Scheduled Fixtures',
    officialScheduleSub: 'Official schedule by round and competition',
    leagueStandingsTitle: 'League Standings',
    viewFullTable: 'View full table ›',
    homeAwayTitle: 'Home vs Away Performance (Official)',
    homeRecord: 'Home Record',
    awayRecord: 'Away Record',
    goalsLabel: 'Goals:',
    clubStadium: 'Club Stadium',
    capacityLabel: 'Capacity:',
    officialClubSquad: 'Official Club Squad',
    registeredPlayersSub: 'Registered squad players for the current season (click any player for full stats)',
    viewAllPlayers: 'View all players ›',
    yearsShort: 'yrs',
    fullStandingsTitle: 'Full Standings',
    clickAnyTeamSub: 'Click any team in the table to open its dedicated profile page',
    filterOverall: 'Overall',
    filterHome: 'Home',
    filterAway: 'Away',
    headCoachLabel: 'Head Coach:',
    searchPlayerPlaceholder: 'Search player or #...',
    filterAll: 'All',
    filterGK: 'GK',
    filterDEF: 'DEF',
    filterMID: 'MID',
    filterATT: 'ATT',
    yearsOld: 'years old',
    recentFinishedTitle: 'Recent Finished Matches',
    upcomingFixturesTitle: 'Upcoming Fixtures',
    finalScore: 'FINAL SCORE',
    loadingTimeline: 'Loading official match timeline...',
    possession: 'Possession',
    shotsOnTarget: 'Shots (On Target)',
    corners: 'Corners',
    yellowCards: 'Yellow Cards',
  },
  es: {
    tabOverview: 'Resumen del Club',
    tabStandings: 'Clasificación',
    tabSquad: 'Plantilla',
    tabMatches: 'Partidos',
    posGK: 'Portero',
    posDF: 'Defensa',
    posMF: 'Centrocampista',
    posFW: 'Delantero',
    clickMatchDetails: 'Clic para detalles del partido ↗',
    thClub: 'Equipo',
    thForm: 'Forma',
    selectedBadge: 'SELECCIONADO',
    home: 'Inicio',
    back: '← Volver',
    founded: 'Fundado:',
    seats: 'asientos',
    coach: 'Entrenador:',
    last5Matches: 'Últimos 5 partidos:',
    playedWdl: 'Partidos (V-E-D)',
    goalsDiff: 'Goles (GF:GC)',
    avg: 'prom.',
    over25Goals: 'Más de 2.5 Goles',
    matchesUnit: 'partidos',
    bttsRate: 'Ambos Marcan',
    cleanSheets: 'Porterías a cero:',
    loadingClub: 'Cargando perfil oficial de',
    recentOfficialMatches: 'Últimos Partidos Oficiales',
    clickMatchOrTeamHint: 'Haz clic en un partido para ver la cronología o en un club para su perfil',
    allMatchesLink: 'Todos los partidos ›',
    upcomingScheduled: 'Próximos Partidos Programados',
    officialScheduleSub: 'Calendario oficial por jornada y competición',
    leagueStandingsTitle: 'Posición en la Tabla',
    viewFullTable: 'Ver tabla completa ›',
    homeAwayTitle: 'Rendimiento Local vs Visitante (Oficial)',
    homeRecord: 'Como Local',
    awayRecord: 'Como Visitante',
    goalsLabel: 'Goles:',
    clubStadium: 'Estadio del Club',
    capacityLabel: 'Capacidad:',
    officialClubSquad: 'Plantilla Oficial del Club',
    registeredPlayersSub: 'Jugadores inscritos en la temporada actual (clic en un jugador para sus estadísticas)',
    viewAllPlayers: 'Ver todos los jugadores ›',
    yearsShort: 'a.',
    fullStandingsTitle: 'Clasificación Completa',
    clickAnyTeamSub: 'Haz clic en cualquier equipo de la tabla para abrir su perfil',
    filterOverall: 'Total',
    filterHome: 'Local',
    filterAway: 'Visitante',
    headCoachLabel: 'Entrenador:',
    searchPlayerPlaceholder: 'Buscar jugador o dorsal...',
    filterAll: 'Todos',
    filterGK: 'POR',
    filterDEF: 'DEF',
    filterMID: 'MED',
    filterATT: 'DEL',
    yearsOld: 'años',
    recentFinishedTitle: 'Últimos Partidos Jugados',
    upcomingFixturesTitle: 'Próximos Partidos',
    finalScore: 'RESULTADO FINAL',
    loadingTimeline: 'Cargando cronología oficial del partido...',
    possession: 'Posesión',
    shotsOnTarget: 'Tiros (A Puerta)',
    corners: 'Córners',
    yellowCards: 'Tarjetas Amarillas',
  },
  de: {
    tabOverview: 'Vereinsübersicht',
    tabStandings: 'Tabelle',
    tabSquad: 'Kader & Spieler',
    tabMatches: 'Spiele',
    posGK: 'Torwart',
    posDF: 'Verteidiger',
    posMF: 'Mittelfeld',
    posFW: 'Stürmer',
    clickMatchDetails: 'Klicken für Spieldetails ↗',
    thClub: 'Verein',
    thForm: 'Form',
    selectedBadge: 'GEWÄHLT',
    home: 'Start',
    back: '← Zurück',
    founded: 'Gegründet:',
    seats: 'Plätze',
    coach: 'Trainer:',
    last5Matches: 'Letzte 5 Spiele:',
    playedWdl: 'Spiele (S-U-N)',
    goalsDiff: 'Tore (GF:GA)',
    avg: 'Ø',
    over25Goals: 'Über 2.5 Tore',
    matchesUnit: 'Spiele',
    bttsRate: 'BTTS-Quote',
    cleanSheets: 'Zu-Null-Spiele:',
    loadingClub: 'Lade offizielles Vereinsprofil für',
    recentOfficialMatches: 'Letzte Offizielle Spiele',
    clickMatchOrTeamHint: 'Klicken Sie auf ein Spiel für den Verlauf oder auf einen Verein für das Profil',
    allMatchesLink: 'Alle Spiele ›',
    upcomingScheduled: 'Anstehende Spiele',
    officialScheduleSub: 'Offizieller Spielplan nach Spieltag und Wettbewerb',
    leagueStandingsTitle: 'Tabellenplatz',
    viewFullTable: 'Komplette Tabelle ›',
    homeAwayTitle: 'Heim- vs. Auswärtsbilanz (Offiziell)',
    homeRecord: 'Heimbilanz',
    awayRecord: 'Auswärtsbilanz',
    goalsLabel: 'Tore:',
    clubStadium: 'Vereinsstadion',
    capacityLabel: 'Kapazität:',
    officialClubSquad: 'Offizieller Vereinskader',
    registeredPlayersSub: 'Registrierte Spieler der aktuellen Saison (Spieler anklicken für Statistiken)',
    viewAllPlayers: 'Alle Spieler ansehen ›',
    yearsShort: 'J.',
    fullStandingsTitle: 'Komplette Tabelle',
    clickAnyTeamSub: 'Klicken Sie auf ein Team in der Tabelle, um das Vereinsprofil zu öffnen',
    filterOverall: 'Gesamt',
    filterHome: 'Heim',
    filterAway: 'Auswärts',
    headCoachLabel: 'Cheftrainer:',
    searchPlayerPlaceholder: 'Spieler oder # suchen...',
    filterAll: 'Alle',
    filterGK: 'TW',
    filterDEF: 'ABW',
    filterMID: 'MIT',
    filterATT: 'ANG',
    yearsOld: 'Jahre',
    recentFinishedTitle: 'Letzte Beendete Spiele',
    upcomingFixturesTitle: 'Anstehende Spiele',
    finalScore: 'ENDERGEBNIS',
    loadingTimeline: 'Lade offiziellen Spielverlauf...',
    possession: 'Ballbesitz',
    shotsOnTarget: 'Schüsse (Aufs Tor)',
    corners: 'Ecken',
    yellowCards: 'Gelbe Karten',
  },
  it: {
    tabOverview: 'Panoramica Club',
    tabStandings: 'Classifica',
    tabSquad: 'Rosa & Giocatori',
    tabMatches: 'Partite',
    posGK: 'Portiere',
    posDF: 'Difensore',
    posMF: 'Centrocampista',
    posFW: 'Attaccante',
    clickMatchDetails: 'Clicca per dettagli partita ↗',
    thClub: 'Squadra',
    thForm: 'Forma',
    selectedBadge: 'SELEZIONATO',
    home: 'Home',
    back: '← Indietro',
    founded: 'Fondato:',
    seats: 'posti',
    coach: 'Allenatore:',
    last5Matches: 'Ultime 5 partite:',
    playedWdl: 'Partite (V-N-P)',
    goalsDiff: 'Gol (GF:GS)',
    avg: 'media',
    over25Goals: 'Over 2.5 Gol',
    matchesUnit: 'partite',
    bttsRate: 'Goal/Goal (BTTS)',
    cleanSheets: 'Reti inviolate:',
    loadingClub: 'Caricamento profilo ufficiale per',
    recentOfficialMatches: 'Ultime Partite Ufficiali',
    clickMatchOrTeamHint: 'Clicca su una partita per la cronologia o su una squadra per il profilo',
    allMatchesLink: 'Tutte le partite ›',
    upcomingScheduled: 'Prossime Partite in Programma',
    officialScheduleSub: 'Calendario ufficiale per giornata e competizione',
    leagueStandingsTitle: 'Posizione in Classifica',
    viewFullTable: 'Vedi classifica completa ›',
    homeAwayTitle: 'Rendimento Casa vs Trasferta (Ufficiale)',
    homeRecord: 'In Casa',
    awayRecord: 'In Trasferta',
    goalsLabel: 'Gol:',
    clubStadium: 'Stadio del Club',
    capacityLabel: 'Capienza:',
    officialClubSquad: 'Rosa Ufficiale della Squadra',
    registeredPlayersSub: 'Giocatori tesserati per la stagione attuale (clicca su un giocatore per le statistiche)',
    viewAllPlayers: 'Vedi tutti i giocatori ›',
    yearsShort: 'a.',
    fullStandingsTitle: 'Classifica Completa',
    clickAnyTeamSub: 'Clicca su qualsiasi squadra nella tabella per aprire il profilo',
    filterOverall: 'Totale',
    filterHome: 'Casa',
    filterAway: 'Trasferta',
    headCoachLabel: 'Allenatore:',
    searchPlayerPlaceholder: 'Cerca giocatore o #...',
    filterAll: 'Tutti',
    filterGK: 'POR',
    filterDEF: 'DIF',
    filterMID: 'CEN',
    filterATT: 'ATT',
    yearsOld: 'anni',
    recentFinishedTitle: 'Ultime Partite Giocate',
    upcomingFixturesTitle: 'Prossime Partite',
    finalScore: 'RISULTATO FINALE',
    loadingTimeline: 'Caricamento cronologia ufficiale della partita...',
    possession: 'Possesso',
    shotsOnTarget: 'Tiri (In Porta)',
    corners: 'Corner',
    yellowCards: 'Cartellini Gialli',
  },
  pt: {
    tabOverview: 'Visão Geral do Clube',
    tabStandings: 'Classificação',
    tabSquad: 'Elenco & Jogadores',
    tabMatches: 'Partidas',
    posGK: 'Goleiro',
    posDF: 'Defensor',
    posMF: 'Meio-campista',
    posFW: 'Atacante',
    clickMatchDetails: 'Clique para detalhes da partida ↗',
    thClub: 'Clube',
    thForm: 'Forma',
    selectedBadge: 'SELECIONADO',
    home: 'Início',
    back: '← Voltar',
    founded: 'Fundado:',
    seats: 'lugares',
    coach: 'Treinador:',
    last5Matches: 'Últimos 5 jogos:',
    playedWdl: 'Jogos (V-E-D)',
    goalsDiff: 'Gols (GP:GC)',
    avg: 'méd.',
    over25Goals: 'Mais de 2.5 Gols',
    matchesUnit: 'jogos',
    bttsRate: 'Ambas Marcam',
    cleanSheets: 'Jogos sem sofrer:',
    loadingClub: 'Carregando perfil oficial de',
    recentOfficialMatches: 'Últimas Partidas Oficiais',
    clickMatchOrTeamHint: 'Clique em uma partida para a cronologia ou em um clube para o perfil',
    allMatchesLink: 'Todas as partidas ›',
    upcomingScheduled: 'Próximas Partidas Agendadas',
    officialScheduleSub: 'Calendário oficial por rodada e competição',
    leagueStandingsTitle: 'Posição na Classificação',
    viewFullTable: 'Ver tabela completa ›',
    homeAwayTitle: 'Desempenho Casa vs Fora (Oficial)',
    homeRecord: 'Em Casa',
    awayRecord: 'Fora',
    goalsLabel: 'Gols:',
    clubStadium: 'Estádio do Clube',
    capacityLabel: 'Capacidade:',
    officialClubSquad: 'Elenco Oficial do Clube',
    registeredPlayersSub: 'Jogadores inscritos na temporada atual (clique em um jogador para estatísticas)',
    viewAllPlayers: 'Ver todos os jogadores ›',
    yearsShort: 'a.',
    fullStandingsTitle: 'Classificação Completa',
    clickAnyTeamSub: 'Clique em qualquer clube na tabela para abrir o perfil',
    filterOverall: 'Geral',
    filterHome: 'Casa',
    filterAway: 'Fora',
    headCoachLabel: 'Treinador:',
    searchPlayerPlaceholder: 'Buscar jogador ou nº...',
    filterAll: 'Todos',
    filterGK: 'GOL',
    filterDEF: 'DEF',
    filterMID: 'MEI',
    filterATT: 'ATA',
    yearsOld: 'anos',
    recentFinishedTitle: 'Últimas Partidas Encerradas',
    upcomingFixturesTitle: 'Próximas Partidas',
    finalScore: 'PLACAR FINAL',
    loadingTimeline: 'Carregando cronologia oficial da partida...',
    possession: 'Posse',
    shotsOnTarget: 'Chutes (No Gol)',
    corners: 'Escanteios',
    yellowCards: 'Cartões Amarelos',
  },
  fr: {
    tabOverview: 'Aperçu du Club',
    tabStandings: 'Classement',
    tabSquad: 'Effectif & Joueurs',
    tabMatches: 'Matchs',
    posGK: 'Gardien',
    posDF: 'Défenseur',
    posMF: 'Milieu',
    posFW: 'Attaquant',
    clickMatchDetails: 'Cliquez pour les détails du match ↗',
    thClub: 'Club',
    thForm: 'Forme',
    selectedBadge: 'SÉLECTIONNÉ',
    home: 'Accueil',
    back: '← Retour',
    founded: 'Fondé :',
    seats: 'places',
    coach: 'Entraîneur :',
    last5Matches: '5 derniers matchs :',
    playedWdl: 'Matchs (V-N-D)',
    goalsDiff: 'Buts (BP:BC)',
    avg: 'moy.',
    over25Goals: 'Plus de 2.5 Buts',
    matchesUnit: 'matchs',
    bttsRate: 'Les Deux Marquent',
    cleanSheets: 'Clean sheets :',
    loadingClub: 'Chargement du profil officiel pour',
    recentOfficialMatches: 'Derniers Matchs Officiels',
    clickMatchOrTeamHint: 'Cliquez sur un match pour la chronologie ou sur un club pour son profil',
    allMatchesLink: 'Tous les matchs ›',
    upcomingScheduled: 'Prochains Matchs Programmés',
    officialScheduleSub: 'Calendrier officiel par journée et compétition',
    leagueStandingsTitle: 'Position au Classement',
    viewFullTable: 'Voir le classement complet ›',
    homeAwayTitle: 'Performance Domicile vs Extérieur (Officiel)',
    homeRecord: 'À Domicile',
    awayRecord: 'À l’Extérieur',
    goalsLabel: 'Buts :',
    clubStadium: 'Stade du Club',
    capacityLabel: 'Capacité :',
    officialClubSquad: 'Effectif Officiel du Club',
    registeredPlayersSub: 'Joueurs inscrits pour la saison actuelle (cliquez sur un joueur pour ses statistiques)',
    viewAllPlayers: 'Voir tous les joueurs ›',
    yearsShort: 'ans',
    fullStandingsTitle: 'Classement Complet',
    clickAnyTeamSub: 'Cliquez sur n’importe quel club du tableau pour ouvrir son profil',
    filterOverall: 'Général',
    filterHome: 'Domicile',
    filterAway: 'Extérieur',
    headCoachLabel: 'Entraîneur :',
    searchPlayerPlaceholder: 'Rechercher un joueur ou n°...',
    filterAll: 'Tous',
    filterGK: 'GAR',
    filterDEF: 'DÉF',
    filterMID: 'MIL',
    filterATT: 'ATT',
    yearsOld: 'ans',
    recentFinishedTitle: 'Derniers Matchs Joués',
    upcomingFixturesTitle: 'Prochains Matchs',
    finalScore: 'SCORE FINAL',
    loadingTimeline: 'Chargement de la chronologie officielle du match...',
    possession: 'Possession',
    shotsOnTarget: 'Tirs (Cadrés)',
    corners: 'Corners',
    yellowCards: 'Cartons Jaunes',
  },
  tr: {
    tabOverview: 'Kulüp Özeti',
    tabStandings: 'Puan Durumu',
    tabSquad: 'Kadro & Oyuncular',
    tabMatches: 'Maçlar',
    posGK: 'Kaleci',
    posDF: 'Defans',
    posMF: 'Orta Saha',
    posFW: 'Forvet',
    clickMatchDetails: 'Maç detayları için tıklayın ↗',
    thClub: 'Kulüp',
    thForm: 'Form',
    selectedBadge: 'SEÇİLİ',
    home: 'Ana Sayfa',
    back: '← Geri',
    founded: 'Kuruluş:',
    seats: 'kapasite',
    coach: 'Teknik Direktör:',
    last5Matches: 'Son 5 maç:',
    playedWdl: 'Maçlar (G-B-M)',
    goalsDiff: 'Goller (AG:YG)',
    avg: 'ort.',
    over25Goals: '2.5 Üst Gol',
    matchesUnit: 'maç',
    bttsRate: 'KG Var (BTTS)',
    cleanSheets: 'Gol yemeden:',
    loadingClub: 'Resmi kulüp profili yükleniyor:',
    recentOfficialMatches: 'Son Resmi Maçlar',
    clickMatchOrTeamHint: 'Akış için maça veya profili için takım adına tıklayın',
    allMatchesLink: 'Tüm maçlar ›',
    upcomingScheduled: 'Yaklaşan Maçlar',
    officialScheduleSub: 'Hafta ve turnuvaya göre resmi fikstür',
    leagueStandingsTitle: 'Lig Puan Durumu',
    viewFullTable: 'Tüm tabloyu gör ›',
    homeAwayTitle: 'İç Saha vs Deplasman Performansı',
    homeRecord: 'İç Saha',
    awayRecord: 'Deplasman',
    goalsLabel: 'Goller:',
    clubStadium: 'Kulüp Stadyumu',
    capacityLabel: 'Kapasite:',
    officialClubSquad: 'Resmi Kulüp Kadrosu',
    registeredPlayersSub: 'Mevcut sezon kadrosu (istatistikler için oyuncuya tıklayın)',
    viewAllPlayers: 'Tüm oyuncuları gör ›',
    yearsShort: 'y.',
    fullStandingsTitle: 'Tam Puan Durumu',
    clickAnyTeamSub: 'Profilini açmak için tablodaki herhangi bir takıma tıklayın',
    filterOverall: 'Genel',
    filterHome: 'İç Saha',
    filterAway: 'Deplasman',
    headCoachLabel: 'Teknik Direktör:',
    searchPlayerPlaceholder: 'Oyuncu veya numara ara...',
    filterAll: 'Tümü',
    filterGK: 'KL',
    filterDEF: 'DF',
    filterMID: 'OS',
    filterATT: 'FV',
    yearsOld: 'yaş',
    recentFinishedTitle: 'Son Oynanan Maçlar',
    upcomingFixturesTitle: 'Gelecek Maçlar',
    finalScore: 'MAÇ SONUCU',
    loadingTimeline: 'Resmi maç akışı yükleniyor...',
    possession: 'Topla Oynama',
    shotsOnTarget: 'Şut (İsabetli)',
    corners: 'Korner',
    yellowCards: 'Sarı Kart',
  },
  pl: {
    tabOverview: 'Przegląd Klubu',
    tabStandings: 'Tabela',
    tabSquad: 'Kadra i Piłkarze',
    tabMatches: 'Mecze',
    posGK: 'Bramkarz',
    posDF: 'Obrońca',
    posMF: 'Pomocnik',
    posFW: 'Napastnik',
    clickMatchDetails: 'Kliknij po szczegóły meczu ↗',
    thClub: 'Klub',
    thForm: 'Forma',
    selectedBadge: 'WYBRANY',
    home: 'Start',
    back: '← Wstecz',
    founded: 'Założony:',
    seats: 'miejsc',
    coach: 'Trener:',
    last5Matches: 'Ostatnie 5 meczów:',
    playedWdl: 'Mecze (Z-R-P)',
    goalsDiff: 'Bramki (BZ:BS)',
    avg: 'śr.',
    over25Goals: 'Powyżej 2.5 Gola',
    matchesUnit: 'meczów',
    bttsRate: 'BTTS (Obie strzelą)',
    cleanSheets: 'Czyste konta:',
    loadingClub: 'Ładowanie oficjalnego profilu dla',
    recentOfficialMatches: 'Ostatnie Oficjalne Mecze',
    clickMatchOrTeamHint: 'Kliknij mecz, aby zobaczyć przebieg, lub nazwę klubu, aby otworzyć profil',
    allMatchesLink: 'Wszystkie mecze ›',
    upcomingScheduled: 'Nadchodzące Mecze',
    officialScheduleSub: 'Oficjalny terminarz według kolejek i rozgrywek',
    leagueStandingsTitle: 'Pozycja w Tabeli',
    viewFullTable: 'Zobacz pełną tabelę ›',
    homeAwayTitle: 'Bilans Dom vs Wyjazd (Oficjalny)',
    homeRecord: 'U Siebie',
    awayRecord: 'Na Wyjeździe',
    goalsLabel: 'Bramki:',
    clubStadium: 'Stadion Klubu',
    capacityLabel: 'Pojemność:',
    officialClubSquad: 'Oficjalna Kadra Klubu',
    registeredPlayersSub: 'Zarejestrowani piłkarze na obecny sezon (kliknij piłkarza po pełne statystyki)',
    viewAllPlayers: 'Zobacz wszystkich piłkarzy ›',
    yearsShort: 'l.',
    fullStandingsTitle: 'Pełna Tabela',
    clickAnyTeamSub: 'Kliknij dowolną drużynę w tabeli, aby otworzyć jej profil',
    filterOverall: 'Ogółem',
    filterHome: 'Dom',
    filterAway: 'Wyjazd',
    headCoachLabel: 'Trener:',
    searchPlayerPlaceholder: 'Szukaj piłkarza lub nr...',
    filterAll: 'Wszyscy',
    filterGK: 'BR',
    filterDEF: 'OBR',
    filterMID: 'POM',
    filterATT: 'NAP',
    yearsOld: 'lat',
    recentFinishedTitle: 'Ostatnie Rozegrane Mecze',
    upcomingFixturesTitle: 'Nadchodzące Mecze',
    finalScore: 'WYNIK KOŃCOWY',
    loadingTimeline: 'Ładowanie oficjalnego przebiegu meczu...',
    possession: 'Posiadanie',
    shotsOnTarget: 'Strzały (Celne)',
    corners: 'Rzuty rożne',
    yellowCards: 'Żółte Kartki',
  },
  el: {
    tabOverview: 'Επισκόπηση Ομάδας',
    tabStandings: 'Βαθμολογία',
    tabSquad: 'Ρόστερ & Παίκτες',
    tabMatches: 'Αγώνες',
    posGK: 'Τερματοφύλακας',
    posDF: 'Αμυντικός',
    posMF: 'Μέσος',
    posFW: 'Επιθετικός',
    clickMatchDetails: 'Κλικ για λεπτομέρειες αγώνα ↗',
    thClub: 'Ομάδα',
    thForm: 'Φόρμα',
    selectedBadge: 'ΕΠΙΛΕΓΜΕΝΗ',
    home: 'Αρχική',
    back: '← Πίσω',
    founded: 'Ίδρυση:',
    seats: 'θέσεις',
    coach: 'Προπονητής:',
    last5Matches: 'Τελευταίοι 5 αγώνες:',
    playedWdl: 'Αγώνες (Ν-Ι-Η)',
    goalsDiff: 'Γκολ (Υπέρ:Κατά)',
    avg: 'μ.ο.',
    over25Goals: 'Over 2.5 Γκολ',
    matchesUnit: 'αγώνες',
    bttsRate: 'Goal/Goal (BTTS)',
    cleanSheets: 'Καθαρές εστίες:',
    loadingClub: 'Φόρτωση επίσημου προφίλ για',
    recentOfficialMatches: 'Τελευταίοι Επίσημοι Αγώνες',
    clickMatchOrTeamHint: 'Κάντε κλικ σε αγώνα για ροή ή σε ομάδα για το προφίλ της',
    allMatchesLink: 'Όλοι οι αγώνες ›',
    upcomingScheduled: 'Επερχόμενοι Αγώνες',
    officialScheduleSub: 'Επίσημο πρόγραμμα ανά αγωνιστική',
    leagueStandingsTitle: 'Θέση στη Βαθμολογία',
    viewFullTable: 'Πλήρης βαθμολογία ›',
    homeAwayTitle: 'Επίδοση Εντός vs Εκτός',
    homeRecord: 'Εντός Έδρας',
    awayRecord: 'Εκτός Έδρας',
    goalsLabel: 'Γκολ:',
    clubStadium: 'Γήπεδο Ομάδας',
    capacityLabel: 'Χωρητικότητα:',
    officialClubSquad: 'Επίσημο Ρόστερ Ομάδας',
    registeredPlayersSub: 'Δηλωμένοι παίκτες για την τρέχουσα σεζόν (κλικ σε παίκτη για στατιστικά)',
    viewAllPlayers: 'Όλοι οι παίκτες ›',
    yearsShort: 'ετ.',
    fullStandingsTitle: 'Πλήρης Βαθμολογία',
    clickAnyTeamSub: 'Κάντε κλικ σε οποιαδήποτε ομάδα στον πίνακα για το προφίλ της',
    filterOverall: 'Σύνολο',
    filterHome: 'Εντός',
    filterAway: 'Εκτός',
    headCoachLabel: 'Προπονητής:',
    searchPlayerPlaceholder: 'Αναζήτηση παίκτη ή #...',
    filterAll: 'Όλοι',
    filterGK: 'ΤΕΡ',
    filterDEF: 'ΑΜΥ',
    filterMID: 'ΜΕΣ',
    filterATT: 'ΕΠΙ',
    yearsOld: 'ετών',
    recentFinishedTitle: 'Τελευταίοι Αγώνες',
    upcomingFixturesTitle: 'Επερχόμενοι Αγώνες',
    finalScore: 'ΤΕΛΙΚΟ ΣΚΟΡ',
    loadingTimeline: 'Φόρτωση επίσημης ροής αγώνα...',
    possession: 'Κατοχή',
    shotsOnTarget: 'Σουτ (Εστία)',
    corners: 'Κόρνερ',
    yellowCards: 'Κίτρινες Κάρτες',
  },
  ro: {
    tabOverview: 'Prezentare Club',
    tabStandings: 'Clasament',
    tabSquad: 'Lot & Jucători',
    tabMatches: 'Meciuri',
    posGK: 'Portar',
    posDF: 'Fundaș',
    posMF: 'Mijlocaș',
    posFW: 'Atacant',
    clickMatchDetails: 'Apasă pentru detalii meci ↗',
    thClub: 'Echipă',
    thForm: 'Formă',
    selectedBadge: 'SELECTAT',
    home: 'Acasă',
    back: '← Înapoi',
    founded: 'Fondat:',
    seats: 'locuri',
    coach: 'Antrenor:',
    last5Matches: 'Ultimele 5 meciuri:',
    playedWdl: 'Meciuri (V-E-Î)',
    goalsDiff: 'Goluri (GM:GP)',
    avg: 'med.',
    over25Goals: 'Peste 2.5 Goluri',
    matchesUnit: 'meciuri',
    bttsRate: 'Ambele Marchează',
    cleanSheets: 'Fără gol primit:',
    loadingClub: 'Se încarcă profilul oficial pentru',
    recentOfficialMatches: 'Ultimele Meciuri Oficiale',
    clickMatchOrTeamHint: 'Apasă pe un meci pentru cronologie sau pe o echipă pentru profil',
    allMatchesLink: 'Toate meciurile ›',
    upcomingScheduled: 'Meciuri Următoare',
    officialScheduleSub: 'Program oficial pe etape și competiții',
    leagueStandingsTitle: 'Poziția în Clasament',
    viewFullTable: 'Vezi clasamentul complet ›',
    homeAwayTitle: 'Performanță Acasă vs Deplasare (Oficial)',
    homeRecord: 'Acasă',
    awayRecord: 'Deplasare',
    goalsLabel: 'Goluri:',
    clubStadium: 'Stadionul Clubului',
    capacityLabel: 'Capacitate:',
    officialClubSquad: 'Lotul Oficial al Clubului',
    registeredPlayersSub: 'Jucători înregistrați în sezonul actual (apasă pe un jucător pentru statistici)',
    viewAllPlayers: 'Vezi toți jucătorii ›',
    yearsShort: 'ani',
    fullStandingsTitle: 'Clasament Complet',
    clickAnyTeamSub: 'Apasă pe orice echipă din tabel pentru a deschide profilul',
    filterOverall: 'Total',
    filterHome: 'Acasă',
    filterAway: 'Deplasare',
    headCoachLabel: 'Antrenor principal:',
    searchPlayerPlaceholder: 'Caută jucător sau nr...',
    filterAll: 'Toți',
    filterGK: 'POR',
    filterDEF: 'FUN',
    filterMID: 'MIJ',
    filterATT: 'ATA',
    yearsOld: 'ani',
    recentFinishedTitle: 'Ultimele Meciuri Jucate',
    upcomingFixturesTitle: 'Meciuri Următoare',
    finalScore: 'SCOR FINAL',
    loadingTimeline: 'Se încarcă cronologia oficială a meciului...',
    possession: 'Posesie',
    shotsOnTarget: 'Șuturi (Pe Poartă)',
    corners: 'Cornere',
    yellowCards: 'Cartonașe Galbene',
  },
  ru: {
    tabOverview: 'Обзор клуба',
    tabStandings: 'Таблица',
    tabSquad: 'Состав и игроки',
    tabMatches: 'Матчи',
    posGK: 'Вратарь',
    posDF: 'Защитник',
    posMF: 'Полузащитник',
    posFW: 'Нападающий',
    clickMatchDetails: 'Нажмите для деталей матча ↗',
    thClub: 'Клуб',
    thForm: 'Форма',
    selectedBadge: 'ВЫБРАН',
    home: 'Главная',
    back: '← Назад',
    founded: 'Основан:',
    seats: 'мест',
    coach: 'Тренер:',
    last5Matches: 'Последние 5 матчей:',
    playedWdl: 'Матчи (В-Н-П)',
    goalsDiff: 'Голы (ЗГ:ПГ)',
    avg: 'ср.',
    over25Goals: 'Тотал Б 2.5',
    matchesUnit: 'матчей',
    bttsRate: 'Обе забьют (BTTS)',
    cleanSheets: 'Сухие матчи:',
    loadingClub: 'Загрузка официального профиля клуба',
    recentOfficialMatches: 'Последние официальные матчи',
    clickMatchOrTeamHint: 'Нажмите на матч для хронологии или на клуб для открытия профиля',
    allMatchesLink: 'Все матчи ›',
    upcomingScheduled: 'Предстоящие матчи по расписанию',
    officialScheduleSub: 'Официальный календарь по турам и турнирам',
    leagueStandingsTitle: 'Позиция в таблице',
    viewFullTable: 'Вся таблица ›',
    homeAwayTitle: 'Статистика Дома vs На выезде',
    homeRecord: 'Дома',
    awayRecord: 'На выезде',
    goalsLabel: 'Голы:',
    clubStadium: 'Стадион клуба',
    capacityLabel: 'Вместимость:',
    officialClubSquad: 'Официальный состав клуба',
    registeredPlayersSub: 'Заявленные игроки текущего сезона (нажмите на игрока для полной статистики)',
    viewAllPlayers: 'Все игроки ›',
    yearsShort: 'л.',
    fullStandingsTitle: 'Полная таблица',
    clickAnyTeamSub: 'Нажмите на любую команду в таблице, чтобы открыть ее страницу',
    filterOverall: 'Всего',
    filterHome: 'Дома',
    filterAway: 'В гостях',
    headCoachLabel: 'Главный тренер:',
    searchPlayerPlaceholder: 'Поиск игрока или №...',
    filterAll: 'Все',
    filterGK: 'ВР',
    filterDEF: 'ЗАЩ',
    filterMID: 'ПЗ',
    filterATT: 'НАП',
    yearsOld: 'лет',
    recentFinishedTitle: 'Последние сыгранные матчи',
    upcomingFixturesTitle: 'Предстоящие матчи',
    finalScore: 'ИТОГОВЫЙ СЧЕТ',
    loadingTimeline: 'Загрузка официальной хронологии матча...',
    possession: 'Владение',
    shotsOnTarget: 'Удары (В створ)',
    corners: 'Угловые',
    yellowCards: 'Желтые карточки',
  },
};

export const TeamDetailPage: React.FC<TeamDetailPageProps> = ({
  language,
  target,
  allMatches,
  onBack,
  onSelectMatch,
  setActiveTab,
}) => {
  const tt = TEAM_DICT[language] || TEAM_DICT.en;
  const [loading, setLoading] = useState<boolean>(true);
  const [intel, setIntel] = useState<TeamIntelResponse | null>(null);
  const [subTab, setSubTab] = useState<'overview' | 'stats' | 'compare' | 'standings' | 'squad' | 'matches'>('overview');
  const [standingsMode, setStandingsMode] = useState<'all' | 'home' | 'away'>('all');
  const [posFilter, setPosFilter] = useState<string>('ALL');
  const [playerSearch, setPlayerSearch] = useState<string>('');
  const [playerSort, setPlayerSort] = useState<'default' | 'goals' | 'assists' | 'shots' | 'passesKey' | 'defense' | 'foulsCards' | 'rating' | 'minutes'>('default');
  const [statsCategoryFilter, setStatsCategoryFilter] = useState<'all' | 'goals' | 'shots' | 'control' | 'discipline' | 'tactics'>('all');
  const [squadViewMode, setSquadViewMode] = useState<'cards' | 'table'>('cards');

  // Team vs Team & Player vs Player Comparison state
  const [compareMode, setCompareMode] = useState<'teams' | 'players'>('teams');
  const [compareTeamQuery, setCompareTeamQuery] = useState<string>('');
  const [compareTeamSearchResults, setCompareTeamSearchResults] = useState<Array<{ id: number; name: string; country: string | null; logo: string }>>([]);
  const [compareTeamSearching, setCompareTeamSearching] = useState<boolean>(false);
  const [compareOpponentIntel, setCompareOpponentIntel] = useState<TeamIntelResponse | null>(null);
  const [compareOpponentLoading, setCompareOpponentLoading] = useState<boolean>(false);

  const [comparePlayerAId, setComparePlayerAId] = useState<number>(0);
  const [comparePlayerBId, setComparePlayerBId] = useState<number>(0);
  const [extPlayerQuery, setExtPlayerQuery] = useState<string>('');
  const [extPlayerResults, setExtPlayerResults] = useState<Array<{ id: number; name: string; fullName: string; position: string | null; photo: string }>>([]);
  const [extPlayerSearching, setExtPlayerSearching] = useState<boolean>(false);
  const [extPlayerBStats, setExtPlayerBStats] = useState<TeamPlayerStats | null>(null);
  const [extPlayerBClub, setExtPlayerBClub] = useState<string>('');
  const [extPlayerBLoading, setExtPlayerBLoading] = useState<boolean>(false);

  // Modal state when clicking a form dot or a past match
  const [selectedFixture, setSelectedFixture] = useState<TeamFixtureItem | null>(null);
  const [fixtureModalIntel, setFixtureModalIntel] = useState<PastFixtureModalIntel | null>(null);
  const [fixtureModalLoading, setFixtureModalLoading] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setSubTab('overview');
    setCompareOpponentIntel(null);
    setExtPlayerBStats(null);

    const params = new URLSearchParams();
    if (target.teamId) params.set('teamId', String(target.teamId));
    if (target.teamName) params.set('name', target.teamName);
    if (target.leagueId) params.set('leagueId', String(target.leagueId));

    fetch(`/api/football/team-intel?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: TeamIntelResponse | null) => {
        if (!active) return;
        setIntel(data);
        setLoading(false);

        if (data?.found) {
          // Pre-select top 2 players with stats for Player vs Player comparison
          const squadWithStats = (data.squad || []).filter(
            (p) => p.stats && (p.stats.appearances > 0 || p.stats.goals > 0 || p.stats.shotsTotal > 0)
          );
          const sortedForCompare = [...(squadWithStats.length >= 2 ? squadWithStats : data.squad || [])].sort(
            (a, b) =>
              (b.stats?.goals || 0) - (a.stats?.goals || 0) ||
              (b.stats?.shotsTotal || 0) - (a.stats?.shotsTotal || 0) ||
              (b.stats?.minutes || 0) - (a.stats?.minutes || 0)
          );
          if (sortedForCompare[0]?.id) setComparePlayerAId(sortedForCompare[0].id);
          if (sortedForCompare[1]?.id) setComparePlayerBId(sortedForCompare[1].id);

          // Pre-select an opponent from the same league standings for instant Team vs Team comparison
          const currentTid = data.team?.id || target.teamId;
          const currentTName = (data.team?.name || target.teamName || '').toLowerCase();
          const leagueRival = (data.standings || []).find(
            (r) =>
              (currentTid ? r.teamId !== currentTid : true) &&
              r.club.toLowerCase() !== currentTName
          );
          if (leagueRival) {
            const oppParams = new URLSearchParams();
            if (leagueRival.teamId) oppParams.set('teamId', String(leagueRival.teamId));
            oppParams.set('name', leagueRival.club);
            if (data.league?.id) oppParams.set('leagueId', String(data.league.id));
            setCompareOpponentLoading(true);
            fetch(`/api/football/team-intel?${oppParams.toString()}`)
              .then((r) => (r.ok ? r.json() : null))
              .then((oppData: TeamIntelResponse | null) => {
                if (active && oppData?.found) {
                  setCompareOpponentIntel(oppData);
                }
                if (active) setCompareOpponentLoading(false);
              })
              .catch(() => {
                if (active) setCompareOpponentLoading(false);
              });
          }

          // Register all team & league logos in global registry
          const toRegister: Array<{
            homeTeam?: string;
            awayTeam?: string;
            homeLogo?: string;
            awayLogo?: string;
            league?: string;
            leagueLogo?: string;
          }> = [];
          if (data.team?.name && data.team?.logo) {
            toRegister.push({
              homeTeam: data.team.name,
              homeLogo: data.team.logo,
              league: data.league?.name,
              leagueLogo: data.league?.logo || undefined,
            });
          }
          for (const row of data.standings || []) {
            if (row.club && row.clubLogo) {
              toRegister.push({ homeTeam: row.club, homeLogo: row.clubLogo });
            }
          }
          for (const fx of [...(data.recentMatches || []), ...(data.upcomingMatches || [])]) {
            toRegister.push({
              homeTeam: fx.homeTeam,
              homeLogo: fx.homeLogo,
              awayTeam: fx.awayTeam,
              awayLogo: fx.awayLogo,
              league: fx.league,
              leagueLogo: fx.leagueLogo,
            });
          }
          registerMatchLogos(toRegister);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [target.teamId, target.teamName, target.leagueId]);

  const loadComparisonOpponentTeam = (oppTeamId?: number, oppTeamName?: string) => {
    const params = new URLSearchParams();
    if (oppTeamId) params.set('teamId', String(oppTeamId));
    if (oppTeamName) params.set('name', oppTeamName);
    if (intel?.league?.id) params.set('leagueId', String(intel.league.id));
    setCompareOpponentLoading(true);
    setCompareTeamSearchResults([]);
    setCompareTeamQuery('');
    fetch(`/api/football/team-intel?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((oppData: TeamIntelResponse | null) => {
        if (oppData?.found) {
          setCompareOpponentIntel(oppData);
        }
        setCompareOpponentLoading(false);
      })
      .catch(() => {
        setCompareOpponentLoading(false);
      });
  };

  useEffect(() => {
    const q = compareTeamQuery.trim();
    if (q.length < 3) {
      setCompareTeamSearchResults([]);
      return;
    }
    const timer = setTimeout(() => {
      setCompareTeamSearching(true);
      fetch(`/api/football/team-search?q=${encodeURIComponent(q)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          setCompareTeamSearchResults(Array.isArray(d?.teams) ? d.teams : []);
          setCompareTeamSearching(false);
        })
        .catch(() => setCompareTeamSearching(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [compareTeamQuery]);

  useEffect(() => {
    const q = extPlayerQuery.trim();
    if (q.length < 3) {
      setExtPlayerResults([]);
      return;
    }
    const timer = setTimeout(() => {
      setExtPlayerSearching(true);
      fetch(`/api/football/player-search?q=${encodeURIComponent(q)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          setExtPlayerResults(Array.isArray(d?.players) ? d.players : []);
          setExtPlayerSearching(false);
        })
        .catch(() => setExtPlayerSearching(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [extPlayerQuery]);

  const loadExternalComparisonPlayerB = (playerId: number, playerName: string) => {
    setExtPlayerBLoading(true);
    setExtPlayerResults([]);
    setExtPlayerQuery('');
    fetch(`/api/football/player-intel?playerId=${playerId}&name=${encodeURIComponent(playerName)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.found && d.player) {
          const tot = d.totals || d.summary || {};
          const firstComp = Array.isArray(d.competitions) ? d.competitions[0] : null;
          setExtPlayerBClub(d.primaryTeam?.name || firstComp?.teamName || '');
          setExtPlayerBStats({
            id: Number(d.player.id || playerId),
            name: String(d.player.name || playerName),
            age: d.player.age || null,
            nationality: d.player.nationality || null,
            height: d.player.height || null,
            weight: d.player.weight || null,
            injured: Boolean(d.player.injured),
            photo: d.player.photo || '',
            position: d.player.position || 'Midfielder',
            number: d.player.number || null,
            appearances: Number(tot.appearances || 0),
            lineups: Number(tot.lineups || 0),
            minutes: Number(tot.minutes || 0),
            rating: tot.avgRating ? Number(tot.avgRating) : null,
            goals: Number(tot.goals || 0),
            assists: Number(tot.assists || 0),
            conceded: Number(tot.conceded || 0),
            saves: Number(tot.saves || 0),
            shotsTotal: Number(tot.shotsTotal || 0),
            shotsOn: Number(tot.shotsOn || 0),
            shotsOff: Math.max(0, Number(tot.shotsTotal || 0) - Number(tot.shotsOn || 0)),
            passesTotal: Number(tot.passesTotal || 0),
            passesKey: Number(tot.passesKey || 0),
            passesAccuracy: firstComp?.passesAccuracy ? Number(firstComp.passesAccuracy) : null,
            tacklesTotal: Number(tot.tacklesTotal || 0),
            blocks: Number(tot.blocks || 0),
            interceptions: Number(tot.interceptions || 0),
            duelsTotal: Number(tot.duelsTotal || 0),
            duelsWon: Number(tot.duelsWon || 0),
            dribblesAttempts: Number(tot.dribblesAttempts || 0),
            dribblesSuccess: Number(tot.dribblesSuccess || 0),
            foulsDrawn: Number(tot.foulsDrawn || 0),
            foulsCommitted: Number(tot.foulsCommitted || 0),
            yellowCards: Number(tot.yellowCards || 0),
            yellowRedCards: 0,
            redCards: Number(tot.redCards || 0),
            penaltiesWon: Number(tot.penaltiesWon || 0),
            penaltiesCommitted: 0,
            penaltiesScored: Number(tot.penaltiesScored || 0),
            penaltiesMissed: Number(tot.penaltiesMissed || 0),
            penaltiesSaved: 0,
          });
        }
        setExtPlayerBLoading(false);
      })
      .catch(() => setExtPlayerBLoading(false));
  };

  // Fetch deep fixture events/stats when user clicks a past match or W/D/L dot
  useEffect(() => {
    if (!selectedFixture?.fixtureId) {
      setFixtureModalIntel(null);
      return;
    }
    let active = true;
    setFixtureModalLoading(true);
    const rawId = selectedFixture.fixtureId.replace(/^api-/, '');
    fetch(`/api/football/match-intel/${rawId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active) {
          setFixtureModalIntel(data?.found ? data : null);
          setFixtureModalLoading(false);
        }
      })
      .catch(() => {
        if (active) setFixtureModalLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedFixture]);

  const teamName = intel?.team?.name || target.teamName;
  const teamLogo = intel?.team?.logo || target.teamLogo;
  const teamId = intel?.team?.id || target.teamId;

  // Upgrade URL to canonical /team/:id and update document.title once team intel loads
  useEffect(() => {
    if (teamId) {
      const canonicalPath = `/team/${teamId}`;
      if (window.location.pathname !== canonicalPath) {
        window.history.replaceState({}, '', canonicalPath);
      }
    }
    if (teamName && !teamName.startsWith('Club #')) {
      document.title = `${teamName} — ${tt.tabOverview} | Oddspira`;
    }
  }, [teamId, teamName, tt.tabOverview]);

  const standings = intel?.standings || [];
  const squad = intel?.squad || [];
  const recentMatches = intel?.recentMatches || [];
  const upcomingMatches = intel?.upcomingMatches || [];
  const venue = intel?.venue || null;
  const coach = intel?.coach || null;
  const statsSummary = intel?.realStatsSummary || null;
  const detailedStats = intel?.detailedTeamStats || null;
  const teamStanding = intel?.teamStanding || null;

  const hasStandings = standings.length > 0;
  const hasSquad = squad.length > 0;
  const hasMatches = recentMatches.length > 0 || upcomingMatches.length > 0;
  const hasDetailedStats = Boolean(
    detailedStats &&
      (isPositiveStat(detailedStats.played) ||
        isPositiveStat(detailedStats.goalsFor) ||
        isPositiveStat(detailedStats.shotsTotal) ||
        isPositiveStat(detailedStats.cornersFor))
  );

  // Dynamic Navigation Tabs — strictly hiding any tab for which API-Football has no data
  const navTabs = useMemo(() => {
    const isBg = language === 'bg';
    return [
      {
        key: 'overview' as const,
        label: tt.tabOverview,
        icon: '🛡️',
        visible: true,
      },
      {
        key: 'stats' as const,
        label: isBg ? 'Пълна Статистика (xG, Удари, Пасове)' : 'Team Statistics (xG, Shots, Passes)',
        icon: '📊',
        visible: hasDetailedStats,
      },
      {
        key: 'squad' as const,
        label: `${tt.tabSquad} (${squad.length})`,
        icon: '👕',
        visible: hasSquad,
      },
      {
        key: 'compare' as const,
        label: isBg ? 'Сравни: Отбор vs Отбор / Играч vs Играч' : 'Compare: Team vs Team / Player vs Player',
        icon: '⚔️',
        visible: hasDetailedStats || hasSquad,
      },
      {
        key: 'standings' as const,
        label: `${tt.tabStandings} (${standings.length})`,
        icon: '🏆',
        visible: hasStandings,
      },
      {
        key: 'matches' as const,
        label: `${tt.tabMatches} (${recentMatches.length + upcomingMatches.length})`,
        icon: '📅',
        visible: hasMatches,
      },
    ].filter((t) => t.visible);
  }, [tt, language, hasDetailedStats, hasStandings, hasSquad, hasMatches, standings.length, squad.length, recentMatches.length, upcomingMatches.length]);

  const positionLabel = (pos: string) => {
    const p = pos.toLowerCase();
    if (p.includes('goal')) return tt.posGK;
    if (p.includes('def')) return tt.posDF;
    if (p.includes('mid')) return tt.posMF;
    if (p.includes('att') || p.includes('forw')) return tt.posFW;
    return pos;
  };

  const filteredSquad = useMemo(() => {
    const base = squad.filter((p) => {
      if (posFilter !== 'ALL' && p.position.toLowerCase() !== posFilter.toLowerCase()) {
        return false;
      }
      if (
        playerSearch.trim() &&
        !p.name.toLowerCase().includes(playerSearch.trim().toLowerCase()) &&
        String(p.number || '') !== playerSearch.trim()
      ) {
        return false;
      }
      return true;
    });

    if (playerSort === 'default') return base;
    return [...base].sort((a, b) => {
      const sa = a.stats;
      const sb = b.stats;
      if (playerSort === 'goals') {
        return (sb?.goals || 0) - (sa?.goals || 0) || (sb?.assists || 0) - (sa?.assists || 0);
      }
      if (playerSort === 'assists') {
        return (sb?.assists || 0) - (sa?.assists || 0) || (sb?.passesKey || 0) - (sa?.passesKey || 0);
      }
      if (playerSort === 'shots') {
        return (sb?.shotsTotal || 0) - (sa?.shotsTotal || 0) || (sb?.shotsOn || 0) - (sa?.shotsOn || 0);
      }
      if (playerSort === 'passesKey') {
        return (sb?.passesKey || 0) - (sa?.passesKey || 0) || (sb?.passesTotal || 0) - (sa?.passesTotal || 0);
      }
      if (playerSort === 'defense') {
        const bDef = (sb?.tacklesTotal || 0) + (sb?.interceptions || 0) + (sb?.duelsWon || 0);
        const aDef = (sa?.tacklesTotal || 0) + (sa?.interceptions || 0) + (sa?.duelsWon || 0);
        return bDef - aDef;
      }
      if (playerSort === 'foulsCards') {
        const bSum = (sb?.foulsCommitted || 0) + (sb?.yellowCards || 0) * 2 + (sb?.redCards || 0) * 4;
        const aSum = (sa?.foulsCommitted || 0) + (sa?.yellowCards || 0) * 2 + (sa?.redCards || 0) * 4;
        return bSum - aSum;
      }
      if (playerSort === 'rating') {
        return (sb?.rating || 0) - (sa?.rating || 0);
      }
      if (playerSort === 'minutes') {
        return (sb?.minutes || 0) - (sa?.minutes || 0);
      }
      return 0;
    });
  }, [squad, posFilter, playerSearch, playerSort]);

  // Top 6 Squad Leaders Strip — Instant visual discovery without searching
  const renderSquadTopLeadersStrip = () => {
    const isBg = language === 'bg';
    const playersWithStats = squad.filter((p) => p.stats && isPositiveStat(p.stats.appearances));
    if (playersWithStats.length === 0) return null;

    const topScorer = [...playersWithStats].sort(
      (a, b) => (b.stats?.goals || 0) - (a.stats?.goals || 0) || (b.stats?.shotsOn || 0) - (a.stats?.shotsOn || 0)
    )[0];
    const topAssister = [...playersWithStats].sort(
      (a, b) => (b.stats?.assists || 0) - (a.stats?.assists || 0) || (b.stats?.passesKey || 0) - (a.stats?.passesKey || 0)
    )[0];
    const topShooter = [...playersWithStats].sort(
      (a, b) => (b.stats?.shotsTotal || 0) - (a.stats?.shotsTotal || 0) || (b.stats?.shotsOn || 0) - (a.stats?.shotsOn || 0)
    )[0];
    const topPlaymaker = [...playersWithStats].sort(
      (a, b) => (b.stats?.passesKey || 0) - (a.stats?.passesKey || 0) || (b.stats?.passesTotal || 0) - (a.stats?.passesTotal || 0)
    )[0];
    const topDefender = [...playersWithStats].sort(
      (a, b) =>
        (b.stats?.tacklesTotal || 0) + (b.stats?.interceptions || 0) -
        ((a.stats?.tacklesTotal || 0) + (a.stats?.interceptions || 0))
    )[0];
    const topAggressive = [...playersWithStats].sort(
      (a, b) =>
        (b.stats?.foulsCommitted || 0) + (b.stats?.yellowCards || 0) * 2 -
        ((a.stats?.foulsCommitted || 0) + (a.stats?.yellowCards || 0) * 2)
    )[0];

    const leaderCards = [
      topScorer && isPositiveStat(topScorer.stats?.goals)
        ? {
            badge: isBg ? '⚽ ТОП ГОЛМАЙСТОР' : '⚽ TOP SCORER',
            border: 'border-[#22c55e]/40 bg-[#081511]',
            accent: 'text-[#43f08a]',
            player: topScorer,
            mainStat: `${topScorer.stats!.goals} ${isBg ? 'гола' : 'goals'}`,
            subStat: [
              isPositiveStat(topScorer.stats?.assists) ? `${topScorer.stats!.assists} ${isBg ? 'асист.' : 'assists'}` : '',
              isPositiveStat(topScorer.stats?.appearances) ? `${topScorer.stats!.appearances} ${isBg ? 'мача' : 'apps'}` : '',
            ]
              .filter(Boolean)
              .join(' · '),
          }
        : null,
      topAssister && isPositiveStat(topAssister.stats?.assists)
        ? {
            badge: isBg ? '🎯 ТОП АСИСТЕНТ' : '🎯 TOP ASSISTS',
            border: 'border-cyan-400/40 bg-[#08131d]',
            accent: 'text-cyan-300',
            player: topAssister,
            mainStat: `${topAssister.stats!.assists} ${isBg ? 'асист.' : 'assists'}`,
            subStat: [
              isPositiveStat(topAssister.stats?.passesKey) ? `${topAssister.stats!.passesKey} ${isBg ? 'ключ. паса' : 'key passes'}` : '',
              isPositiveStat(topAssister.stats?.goals) ? `${topAssister.stats!.goals} ${isBg ? 'гола' : 'goals'}` : '',
            ]
              .filter(Boolean)
              .join(' · '),
          }
        : null,
      topShooter && isPositiveStat(topShooter.stats?.shotsTotal)
        ? {
            badge: isBg ? '🚀 НАЙ-МНОГО УДАРИ' : '🚀 MOST SHOTS',
            border: 'border-emerald-400/35 bg-[#09141b]',
            accent: 'text-[#43f08a]',
            player: topShooter,
            mainStat: `${topShooter.stats!.shotsTotal} ${isBg ? 'удара' : 'shots'}`,
            subStat: [
              isPositiveStat(topShooter.stats?.shotsOn) ? `${topShooter.stats!.shotsOn} ${isBg ? 'точни' : 'on target'}` : '',
              isPositiveStat(topShooter.stats?.shotsOff) ? `${topShooter.stats!.shotsOff} ${isBg ? 'неточни' : 'off'}` : '',
            ]
              .filter(Boolean)
              .join(' · '),
          }
        : null,
      topPlaymaker && isPositiveStat(topPlaymaker.stats?.passesKey)
        ? {
            badge: isBg ? '🔑 ПЛЕЙМЕЙКЪР (ПАСОВЕ)' : '🔑 TOP PLAYMAKER',
            border: 'border-amber-400/40 bg-[#14120a]',
            accent: 'text-amber-300',
            player: topPlaymaker,
            mainStat: `${topPlaymaker.stats!.passesKey} ${isBg ? 'ключ. паса' : 'key passes'}`,
            subStat: [
              isPositiveStat(topPlaymaker.stats?.passesTotal) ? `${topPlaymaker.stats!.passesTotal} ${isBg ? 'общо паса' : 'passes'}` : '',
              isPositiveStat(topPlaymaker.stats?.passesAccuracy) ? `${topPlaymaker.stats!.passesAccuracy}%` : '',
            ]
              .filter(Boolean)
              .join(' · '),
          }
        : null,
      topDefender &&
      isPositiveStat((topDefender.stats?.tacklesTotal || 0) + (topDefender.stats?.interceptions || 0))
        ? {
            badge: isBg ? '🛡️ ЛИДЕР В ЗАЩИТА' : '🛡️ DEFENSIVE LEADER',
            border: 'border-sky-400/35 bg-[#09131c]',
            accent: 'text-sky-300',
            player: topDefender,
            mainStat: `${(topDefender.stats?.tacklesTotal || 0) + (topDefender.stats?.interceptions || 0)} ${isBg ? 'отнети/пресеч.' : 'tackles+int'}`,
            subStat: [
              isPositiveStat(topDefender.stats?.tacklesTotal) ? `${topDefender.stats!.tacklesTotal} ${isBg ? 'шпагата' : 'tackles'}` : '',
              isPositiveStat(topDefender.stats?.duelsWon) ? `${topDefender.stats!.duelsWon} ${isBg ? 'единоб.' : 'duels'}` : '',
            ]
              .filter(Boolean)
              .join(' · '),
          }
        : null,
      topAggressive &&
      isPositiveStat((topAggressive.stats?.foulsCommitted || 0) + (topAggressive.stats?.yellowCards || 0))
        ? {
            badge: isBg ? '🟨 ФАЛОВЕ & КАРТОНИ' : '🟨 FOULS & CARDS',
            border: 'border-orange-400/35 bg-[#16110c]',
            accent: 'text-orange-300',
            player: topAggressive,
            mainStat: isPositiveStat(topAggressive.stats?.foulsCommitted)
              ? `${topAggressive.stats!.foulsCommitted} ${isBg ? 'фала' : 'fouls'}`
              : `🟨 ${topAggressive.stats!.yellowCards}`,
            subStat: [
              isPositiveStat(topAggressive.stats?.yellowCards) ? `🟨 ${topAggressive.stats!.yellowCards}` : '',
              isPositiveStat(topAggressive.stats?.redCards) ? `🟥 ${topAggressive.stats!.redCards}` : '',
            ]
              .filter(Boolean)
              .join(' · '),
          }
        : null,
    ].filter((c): c is NonNullable<typeof c> => c !== null);

    if (leaderCards.length === 0) return null;

    return (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="text-xs font-extrabold text-white uppercase tracking-wide flex items-center gap-2">
            <span>🏆</span>
            <span>
              {isBg
                ? 'Лидери на отбора с един поглед (Кликни върху играч за пълно досие)'
                : 'Team Leaders at a Glance (Click any player for full dossier)'}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5">
          {leaderCards.map((lc, idx) => (
            <div
              key={idx}
              onClick={(e) =>
                openPlayerProfile(
                  {
                    playerId: lc.player.id || undefined,
                    playerName: lc.player.name,
                    playerPhoto: lc.player.photo || undefined,
                    teamId: teamId || undefined,
                    teamName,
                    teamLogo: teamLogo || undefined,
                    leagueId: intel?.league?.id || undefined,
                    leagueName: intel?.league?.name || undefined,
                    position: lc.player.position,
                    number: lc.player.number,
                  },
                  e
                )
              }
              className={`p-3 rounded-xl border ${lc.border} hover:scale-[1.01] transition-all cursor-pointer flex flex-col justify-between gap-2`}
            >
              <div className="text-[10px] font-mono font-extrabold tracking-wider text-neutral-300">
                {lc.badge}
              </div>
              <div className="flex items-center gap-2.5">
                <img
                  src={lc.player.photo}
                  alt={lc.player.name}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                  className="w-10 h-10 rounded-full object-cover bg-[#111c2a] border border-white/15 shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-white truncate">
                    {lc.player.name}
                  </div>
                  <div className={`text-sm font-black font-mono ${lc.accent}`}>
                    {lc.mainStat}
                  </div>
                </div>
              </div>
              {lc.subStat && (
                <div className="text-[10px] font-mono text-[#8f9cae] border-t border-white/10 pt-1.5 truncate">
                  {lc.subStat}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  const handleFixtureClick = (fx: TeamFixtureItem) => {
    // Check if this fixture is currently in allMatches (live or today's feed)
    const inLiveFeed = allMatches.find(
      (m) =>
        m.id === fx.fixtureId ||
        (m.homeTeam.toLowerCase() === fx.homeTeam.toLowerCase() &&
          m.awayTeam.toLowerCase() === fx.awayTeam.toLowerCase())
    );
    if (inLiveFeed && fx.status !== 'FINISHED') {
      onSelectMatch(inLiveFeed);
      return;
    }
    setSelectedFixture(fx);
  };

  // Interactive W/D/L Form Pills (chronological oldest -> newest left-to-right, matching standings tables)
  const renderFormPills = (matchesList: TeamFixtureItem[]) => {
    const last5 = [...matchesList.slice(0, 5)].reverse();
    if (last5.length === 0) return null;
    return (
      <div className="flex items-center gap-1.5 flex-wrap">
        {last5.map((m, idx) => {
          const res = m.result || 'D';
          return (
            <div key={m.fixtureId || idx} className="relative group">
              <button
                type="button"
                onClick={() => handleFixtureClick(m)}
                className={`w-6 h-6 rounded-md text-[10px] font-mono font-black flex items-center justify-center transition-transform hover:scale-110 cursor-pointer ring-1 ring-white/15 hover:ring-[#43f08a] ${
                  res === 'W'
                    ? 'bg-[#10b981] text-[#04130b]'
                    : res === 'D'
                    ? 'bg-[#475569] text-white'
                    : 'bg-[#ef4444] text-white'
                }`}
              >
                {res}
              </button>

              {/* Rich Hover Tooltip */}
              <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50 w-max max-w-[260px] rounded-xl bg-[#070d15] border border-[#22c55e]/50 px-3 py-2 shadow-2xl text-left">
                <div className="text-[10px] font-mono text-[#8f9cae] flex items-center justify-between gap-3">
                  <span>{m.date}</span>
                  <span className="text-[#43f08a] truncate max-w-[130px]">{m.league}</span>
                </div>
                <div className="text-xs font-extrabold text-white mt-0.5">
                  {m.homeTeam}{' '}
                  <span className="text-[#43f08a] font-mono px-1">
                    {m.homeScore}-{m.awayScore}
                  </span>{' '}
                  {m.awayTeam}
                </div>
                <div className="text-[9px] font-mono text-[#43f08a] mt-1">
                  {tt.clickMatchDetails}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderStandingsTable = (compact = false) => {
    if (!hasStandings) return null;

    // Sort/compute rows according to standingsMode ('all' | 'home' | 'away')
    const computedRows = standings.map((row) => {
      if (standingsMode === 'home' && row.home) {
        const gd = row.home.gf - row.home.ga;
        const pts = row.home.w * 3 + row.home.d;
        return {
          ...row,
          p: row.home.p,
          w: row.home.w,
          d: row.home.d,
          l: row.home.l,
          gf: row.home.gf,
          ga: row.home.ga,
          gd: gd > 0 ? `+${gd}` : String(gd),
          pts,
        };
      }
      if (standingsMode === 'away' && row.away) {
        const gd = row.away.gf - row.away.ga;
        const pts = row.away.w * 3 + row.away.d;
        return {
          ...row,
          p: row.away.p,
          w: row.away.w,
          d: row.away.d,
          l: row.away.l,
          gf: row.away.gf,
          ga: row.away.ga,
          gd: gd > 0 ? `+${gd}` : String(gd),
          pts,
        };
      }
      return row;
    });

    if (standingsMode !== 'all') {
      computedRows.sort((a, b) => b.pts - a.pts || Number(b.gd) - Number(a.gd) || b.gf - a.gf);
    }

    let rowsToDisplay = computedRows;
    if (compact && computedRows.length > 8) {
      const idx = computedRows.findIndex(
        (r) =>
          (teamId && r.teamId === teamId) ||
          r.club.toLowerCase() === teamName.toLowerCase()
      );
      if (idx !== -1) {
        const start = Math.max(0, Math.min(idx - 3, computedRows.length - 8));
        rowsToDisplay = computedRows.slice(start, start + 8);
      } else {
        rowsToDisplay = computedRows.slice(0, 8);
      }
    }

    return (
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="border-b border-[#162232] text-[10px] font-mono text-[#8f9cae] uppercase">
              <th className="py-2 pl-2 pr-1 w-8">#</th>
              <th className="py-2 px-2">{tt.thClub}</th>
              <th className="py-2 px-1.5 text-center">P</th>
              {!compact && (
                <>
                  <th className="py-2 px-1.5 text-center">W</th>
                  <th className="py-2 px-1.5 text-center">D</th>
                  <th className="py-2 px-1.5 text-center">L</th>
                  <th className="py-2 px-2 text-center">GF:GA</th>
                </>
              )}
              <th className="py-2 px-1.5 text-center">GD</th>
              <th className="py-2 px-2 text-center text-white">PTS</th>
              {!compact && (
                <th className="py-2 pl-2 pr-2 text-right">{tt.thForm}</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#131e2c]">
            {rowsToDisplay.map((row, idx) => {
              const isCurrentTeam =
                (teamId && row.teamId === teamId) ||
                row.club.toLowerCase() === teamName.toLowerCase();
              const displayRank = standingsMode === 'all' ? row.rank : idx + 1;

              return (
                <tr
                  key={`${row.rank}-${row.club}`}
                  onClick={() =>
                    openTeamProfile({
                      teamId: row.teamId,
                      teamName: row.club,
                      teamLogo: row.clubLogo,
                      leagueId: intel?.league?.id || undefined,
                      leagueName: intel?.league?.name,
                    })
                  }
                  className={`transition-colors cursor-pointer ${
                    isCurrentTeam
                      ? 'bg-[#0f291e]/90 border-l-2 border-l-[#43f08a]'
                      : 'hover:bg-[#0e1622]'
                  }`}
                >
                  <td className="py-2.5 pl-2 pr-1 font-mono text-[11px] font-bold text-[#8f9cae]">
                    {displayRank}
                  </td>
                  <td className="py-2.5 px-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <TeamBadge
                        name={row.club}
                        logoUrl={row.clubLogo}
                        teamId={row.teamId}
                        size="sm"
                      />
                      <span
                        className={`truncate hover:underline ${
                          isCurrentTeam
                            ? 'font-extrabold text-[#43f08a]'
                            : 'font-semibold text-white'
                        }`}
                      >
                        {row.club}
                      </span>
                      {isCurrentTeam && (
                        <span className="px-1.5 py-0.5 rounded bg-[#22c55e]/20 border border-[#22c55e]/40 text-[9px] font-mono font-bold text-[#43f08a] shrink-0">
                          {tt.selectedBadge}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 px-1.5 text-center font-mono text-neutral-300">
                    {row.p}
                  </td>
                  {!compact && (
                    <>
                      <td className="py-2.5 px-1.5 text-center font-mono text-neutral-300">
                        {row.w}
                      </td>
                      <td className="py-2.5 px-1.5 text-center font-mono text-neutral-300">
                        {row.d}
                      </td>
                      <td className="py-2.5 px-1.5 text-center font-mono text-neutral-300">
                        {row.l}
                      </td>
                      <td className="py-2.5 px-2 text-center font-mono text-neutral-400">
                        {row.gf}:{row.ga}
                      </td>
                    </>
                  )}
                  <td className="py-2.5 px-1.5 text-center font-mono text-neutral-300">
                    {row.gd}
                  </td>
                  <td className="py-2.5 px-2 text-center font-mono font-black text-[#43f08a]">
                    {row.pts}
                  </td>
                  {!compact && (
                    <td className="py-2.5 pl-2 pr-2" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        {(() => {
                          const last5Chrono = isCurrentTeam
                            ? [...recentMatches.slice(0, 5)].reverse()
                            : [];
                          const effectiveRowForm: ('W' | 'D' | 'L')[] =
                            isCurrentTeam && last5Chrono.length > 0
                              ? last5Chrono.map((m) => m.result || 'D')
                              : row.form || [];
                          const offset = effectiveRowForm.length - last5Chrono.length;

                          return effectiveRowForm.map((f, fIdx) => {
                            const matchedFx =
                              isCurrentTeam && fIdx - offset >= 0
                                ? last5Chrono[fIdx - offset]
                                : undefined;
                            const badgeChar: 'W' | 'D' | 'L' = matchedFx?.result || f;

                            return (
                              <button
                                key={fIdx}
                                type="button"
                                title={
                                  matchedFx
                                    ? `${matchedFx.date}: ${matchedFx.homeTeam} ${matchedFx.homeScore}-${matchedFx.awayScore} ${matchedFx.awayTeam} (${badgeChar})`
                                    : `${row.club} (${badgeChar})`
                                }
                                onClick={async (e) => {
                                  e.stopPropagation();
                                  if (matchedFx) {
                                    handleFixtureClick(matchedFx);
                                    return;
                                  }
                                  try {
                                    const qs = new URLSearchParams();
                                    if (row.teamId) qs.set('teamId', String(row.teamId));
                                    qs.set('teamName', row.club);
                                    if (intel?.league?.id) qs.set('leagueId', String(intel.league.id));
                                    const res = await fetch(`/api/football/team-intel?${qs.toString()}`);
                                    if (res.ok) {
                                      const data = await res.json();
                                      if (Array.isArray(data?.recentMatches) && data.recentMatches.length > 0) {
                                        const chrono: TeamFixtureItem[] = [...data.recentMatches.slice(0, 5)].reverse();
                                        const off = effectiveRowForm.length - chrono.length;
                                        const pick =
                                          (fIdx - off >= 0 && fIdx - off < chrono.length
                                            ? chrono[fIdx - off]
                                            : undefined) ||
                                          chrono.find((m) => m.result === badgeChar) ||
                                          chrono[chrono.length - 1];
                                        if (pick) {
                                          setSelectedFixture(pick);
                                          return;
                                        }
                                      }
                                    }
                                  } catch {
                                    // fallback to opening team profile
                                  }
                                  openTeamProfile({
                                    teamId: row.teamId,
                                    teamName: row.club,
                                    teamLogo: row.clubLogo,
                                    leagueId: intel?.league?.id || undefined,
                                    leagueName: intel?.league?.name,
                                  });
                                }}
                                className={`w-4 h-4 rounded-full text-[9px] font-mono font-black flex items-center justify-center transition-transform hover:scale-125 hover:ring-2 hover:ring-white/80 cursor-pointer ${
                                  badgeChar === 'W'
                                    ? 'bg-[#10b981] text-[#04130b]'
                                    : badgeChar === 'D'
                                    ? 'bg-[#475569] text-white'
                                    : 'bg-[#ef4444] text-white'
                                }`}
                              >
                                {badgeChar}
                              </button>
                            );
                          });
                        })()}
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* =================================================================== */}
      {/* TOP BREADCRUMBS & BACK BUTTON */}
      {/* =================================================================== */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#8f9cae]">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="hover:text-white transition-colors cursor-pointer"
          >
            {tt.home}
          </button>
          {intel?.team?.country && (
            <>
              <span className="text-neutral-600">›</span>
              <span className="inline-flex items-center gap-1 text-neutral-300">
                <span>🌍</span>
                <span>{intel.team.country}</span>
              </span>
            </>
          )}
          {intel?.league?.name && (
            <>
              <span className="text-neutral-600">›</span>
              <button
                type="button"
                onClick={(e) =>
                  openCompetitionLeague(
                    {
                      leagueId: intel.league?.id || undefined,
                      leagueName: intel.league?.name || undefined,
                    },
                    e
                  )
                }
                className="hover:text-white transition-colors cursor-pointer"
              >
                {intel.league.name}
              </button>
            </>
          )}
          <span className="text-neutral-600">›</span>
          <span className="text-white font-semibold">{teamName}</span>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="px-3.5 py-1.5 rounded-xl border border-[#1e2d40] bg-[#0b131d] hover:border-[#43f08a]/60 text-xs font-semibold text-[#43f08a] transition-colors cursor-pointer"
        >
          {tt.back}
        </button>
      </div>

      {/* =================================================================== */}
      {/* HERO CLUB PROFILE HEADER BANNER */}
      {/* =================================================================== */}
      <div className="rounded-2xl border border-[#1a2938] bg-gradient-to-r from-[#07111a] via-[#0b1b20] to-[#08111a] p-5 sm:p-7 relative overflow-visible shadow-2xl">
        <div
          className="pointer-events-none absolute inset-0 rounded-2xl overflow-hidden opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 25% 40%, rgba(34, 197, 94, 0.30) 0%, transparent 65%), radial-gradient(rgba(255,255,255,0.1) 1px, transparent 1px)',
            backgroundSize: '100% 100%, 22px 22px',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Left: Club Emblem + Identity + Metadata Badges */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <TeamBadge
              name={teamName}
              logoUrl={teamLogo}
              teamId={teamId}
              clickable={false}
              size="lg"
              className="w-20 h-20 text-lg rounded-2xl shrink-0"
            />

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  {teamName}
                </h1>
                {intel?.team?.code && (
                  <span className="px-2 py-0.5 rounded-md bg-[#111d2b] border border-[#223549] font-mono text-xs font-bold text-[#8f9cae]">
                    {intel.team.code}
                  </span>
                )}
                {teamStanding && (
                  <span className="px-2.5 py-0.5 rounded-md bg-[#0f291e] border border-[#22c55e]/50 font-mono text-xs font-extrabold text-[#43f08a]">
                    #{teamStanding.rank} {intel?.league?.name ? `· ${intel.league.name}` : ''}
                  </span>
                )}
              </div>

              {/* Metadata Pills — strictly showing ONLY fields that exist in API-Football */}
              <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-300">
                {intel?.league?.name && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0c1622] border border-[#1a2a3a]">
                    <LeagueBadge
                      name={intel.league.name}
                      logoUrl={intel.league.logo || undefined}
                      size="xs"
                    />
                    <span className="font-semibold text-white">{intel.league.name}</span>
                    {intel.league.seasonLabel && (
                      <span className="text-[#8f9cae] font-mono">
                        ({intel.league.seasonLabel})
                      </span>
                    )}
                  </span>
                )}

                {intel?.team?.country && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0c1622] border border-[#1a2a3a]">
                    <span>🌍</span>
                    <span>{intel.team.country}</span>
                  </span>
                )}

                {intel?.team?.founded && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0c1622] border border-[#1a2a3a] font-mono">
                    <span>🏛️</span>
                    <span>
                      {tt.founded}{' '}
                      <strong className="text-white">{intel.team.founded}</strong>
                    </span>
                  </span>
                )}

                {venue?.name && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0c1622] border border-[#1a2a3a]">
                    <span>🏟️</span>
                    <strong className="text-white">{venue.name}</strong>
                    {venue.city && <span className="text-[#8f9cae]">({venue.city})</span>}
                    {venue.capacity && (
                      <span className="font-mono text-[#43f08a]">
                        · {venue.capacity.toLocaleString('en-US')} {tt.seats}
                      </span>
                    )}
                  </span>
                )}

                {coach?.name && (
                  <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#0c1622] border border-[#1a2a3a]">
                    <span>👔</span>
                    <span className="text-[#8f9cae]">{tt.coach}</span>
                    <strong className="text-white">{coach.name}</strong>
                    {coach.nationality && (
                      <span className="text-[#8f9cae]">({coach.nationality})</span>
                    )}
                  </span>
                )}
              </div>

              {/* Last 5 Matches Interactive Form Dots */}
              {recentMatches.length > 0 && (
                <div className="pt-1 flex items-center gap-2.5">
                  <span className="text-[11px] font-mono text-[#8f9cae] uppercase">
                    {tt.last5Matches}
                  </span>
                  {renderFormPills(recentMatches)}
                </div>
              )}
            </div>
          </div>

          {/* Right: Season Snapshot KPI Strip (ONLY if real stats exist) */}
          {statsSummary && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
              <div className="rounded-xl border border-[#1b2c3f] bg-[#081018]/90 px-4 py-3 text-center">
                <span className="text-[10px] font-mono text-[#8f9cae] uppercase block">
                  {tt.playedWdl}
                </span>
                <span className="text-lg font-black font-mono text-white mt-0.5 block">
                  {statsSummary.played}
                </span>
                <span className="text-[11px] font-mono text-[#43f08a]">
                  {statsSummary.wins}W · {statsSummary.draws}D · {statsSummary.losses}L
                </span>
              </div>

              <div className="rounded-xl border border-[#1b2c3f] bg-[#081018]/90 px-4 py-3 text-center">
                <span className="text-[10px] font-mono text-[#8f9cae] uppercase block">
                  {tt.goalsDiff}
                </span>
                <span className="text-lg font-black font-mono text-white mt-0.5 block">
                  {statsSummary.goalsFor}:{statsSummary.goalsAgainst}
                </span>
                <span className="text-[11px] font-mono text-neutral-400">
                  {statsSummary.avgGoalsFor} / {statsSummary.avgGoalsAgainst} {tt.avg}
                </span>
              </div>

              {statsSummary.over25Percent !== null && (
                <div className="rounded-xl border border-[#1b2c3f] bg-[#081018]/90 px-4 py-3 text-center">
                  <span className="text-[10px] font-mono text-[#8f9cae] uppercase block">
                    {tt.over25Goals}
                  </span>
                  <span className="text-lg font-black font-mono text-[#43f08a] mt-0.5 block">
                    {statsSummary.over25Percent}%
                  </span>
                  <span className="text-[11px] font-mono text-neutral-400">
                    {statsSummary.over25Count}/{statsSummary.sampleMatchesCount} {tt.matchesUnit}
                  </span>
                </div>
              )}

              {statsSummary.bttsPercent !== null && (
                <div className="rounded-xl border border-[#1b2c3f] bg-[#081018]/90 px-4 py-3 text-center">
                  <span className="text-[10px] font-mono text-[#8f9cae] uppercase block">
                    {tt.bttsRate}
                  </span>
                  <span className="text-lg font-black font-mono text-cyan-400 mt-0.5 block">
                    {statsSummary.bttsPercent}%
                  </span>
                  <span className="text-[11px] font-mono text-neutral-400">
                    {tt.cleanSheets} {statsSummary.cleanSheets}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* =================================================================== */}
      {/* SUB-NAVIGATION TABS (ONLY TABS WITH REAL API DATA ARE RENDERED) */}
      {/* =================================================================== */}
      <div className="flex items-center justify-between gap-3 border-b border-[#162232] pb-3 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          {navTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSubTab(tab.key)}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center gap-2 ${
                subTab === tab.key
                  ? 'bg-[#22c55e] text-[#04130b] shadow-lg shadow-[#22c55e]/20'
                  : 'bg-[#0b111a] border border-[#182434] text-[#8f9cae] hover:text-white hover:border-[#2a3c54]'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* =================================================================== */}
      {/* LOADING SKELETON */}
      {/* =================================================================== */}
      {loading && (
        <div className="rounded-2xl border border-[#182434] bg-[#0b111a] p-10 text-center space-y-3">
          <div className="w-8 h-8 rounded-full border-2 border-[#43f08a] border-t-transparent animate-spin mx-auto" />
          <div className="text-sm font-bold text-white">
            {tt.loadingClub} {teamName}...
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 1: CLUB OVERVIEW (ONLY RENDERS PANELS WITH REAL API DATA) */}
      {/* =================================================================== */}
      {!loading && subTab === 'overview' && (
        <div className="space-y-5">
          {/* TOP ROW: Recent Results + Upcoming Fixtures + Home/Away or Stadium */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* PANEL A: Recent Finished Matches (if available) */}
            {recentMatches.length > 0 && (
              <div
                className={`${
                  upcomingMatches.length > 0 ? 'lg:col-span-6' : 'lg:col-span-8'
                } rounded-2xl border border-[#182434] bg-[#0b111a] p-5 flex flex-col justify-between shadow-xl space-y-4`}
              >
                <div className="flex items-center justify-between border-b border-[#162232] pb-3">
                  <div>
                    <h3 className="text-sm font-extrabold text-white">
                      {tt.recentOfficialMatches}
                    </h3>
                    <p className="text-[11px] text-[#8f9cae]">
                      {tt.clickMatchOrTeamHint}
                    </p>
                  </div>
                  {recentMatches.length > 5 && (
                    <button
                      type="button"
                      onClick={() => setSubTab('matches')}
                      className="text-xs text-[#43f08a] hover:underline cursor-pointer"
                    >
                      {tt.allMatchesLink}
                    </button>
                  )}
                </div>

                <div className="space-y-2 flex-1">
                  {recentMatches.slice(0, 6).map((m) => (
                    <div
                      key={m.fixtureId}
                      onClick={() => handleFixtureClick(m)}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-[#15202e] bg-[#080e16] hover:border-[#43f08a]/50 transition-colors cursor-pointer text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-5 h-5 rounded text-[10px] font-mono font-black flex items-center justify-center shrink-0 ${
                            m.result === 'W'
                              ? 'bg-[#10b981] text-[#04130b]'
                              : m.result === 'D'
                              ? 'bg-[#475569] text-white'
                              : 'bg-[#ef4444] text-white'
                          }`}
                        >
                          {m.result}
                        </span>
                        <div className="text-[10px] font-mono text-[#8f9cae] w-16 shrink-0">
                          <div>{m.date}</div>
                          <div className="truncate text-[9px]">{m.league}</div>
                        </div>
                      </div>

                      {/* Teams & Score */}
                      <div className="flex items-center justify-end gap-2 flex-1 min-w-0">
                        <button
                          type="button"
                          onClick={(e) =>
                            openTeamProfile(
                              {
                                teamId: m.homeTeamId,
                                teamName: m.homeTeam,
                                teamLogo: m.homeLogo,
                                leagueId: m.leagueId,
                                leagueName: m.league,
                              },
                              e
                            )
                          }
                          className={`flex items-center gap-1.5 min-w-0 hover:text-[#43f08a] cursor-pointer ${
                            m.isHome ? 'font-extrabold text-white' : 'text-neutral-300'
                          }`}
                        >
                          <span className="truncate max-w-[110px]">{m.homeTeam}</span>
                          <TeamBadge
                            name={m.homeTeam}
                            logoUrl={m.homeLogo}
                            teamId={m.homeTeamId}
                            size="sm"
                          />
                        </button>

                        <span className="px-2 py-0.5 rounded bg-[#121d2b] border border-[#1e2f44] font-mono font-black text-white shrink-0">
                          {m.homeScore} - {m.awayScore}
                        </span>

                        <button
                          type="button"
                          onClick={(e) =>
                            openTeamProfile(
                              {
                                teamId: m.awayTeamId,
                                teamName: m.awayTeam,
                                teamLogo: m.awayLogo,
                                leagueId: m.leagueId,
                                leagueName: m.league,
                              },
                              e
                            )
                          }
                          className={`flex items-center gap-1.5 min-w-0 hover:text-[#43f08a] cursor-pointer ${
                            !m.isHome ? 'font-extrabold text-white' : 'text-neutral-300'
                          }`}
                        >
                          <TeamBadge
                            name={m.awayTeam}
                            logoUrl={m.awayLogo}
                            teamId={m.awayTeamId}
                            size="sm"
                          />
                          <span className="truncate max-w-[110px]">{m.awayTeam}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* PANEL B: Upcoming Scheduled Fixtures (ONLY if API returns upcoming matches) */}
            {upcomingMatches.length > 0 && (
              <div
                className={`${
                  recentMatches.length > 0 ? 'lg:col-span-6' : 'lg:col-span-12'
                } rounded-2xl border border-[#182434] bg-[#0b111a] p-5 flex flex-col justify-between shadow-xl space-y-4`}
              >
                <div className="flex items-center justify-between border-b border-[#162232] pb-3">
                  <div>
                    <h3 className="text-sm font-extrabold text-white">
                      {tt.upcomingScheduled}
                    </h3>
                    <p className="text-[11px] text-[#8f9cae]">
                      {tt.officialScheduleSub}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-[#0f291e] border border-[#22c55e]/40 text-[10px] font-mono font-bold text-[#43f08a]">
                    {upcomingMatches.length} {tt.matchesUnit}
                  </span>
                </div>

                <div className="space-y-2 flex-1">
                  {upcomingMatches.slice(0, 6).map((m) => (
                    <div
                      key={m.fixtureId}
                      onClick={() => handleFixtureClick(m)}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-[#15202e] bg-[#080e16] hover:border-[#43f08a]/50 transition-colors cursor-pointer text-xs"
                    >
                      <div className="text-[10px] font-mono text-[#8f9cae] w-24 shrink-0">
                        <div className="text-neutral-200 font-bold">{m.date}</div>
                        <div className="truncate text-[9px] text-[#43f08a]">
                          {m.round || m.league}
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2 flex-1 min-w-0">
                        <button
                          type="button"
                          onClick={(e) =>
                            openTeamProfile(
                              {
                                teamId: m.homeTeamId,
                                teamName: m.homeTeam,
                                teamLogo: m.homeLogo,
                                leagueId: m.leagueId,
                                leagueName: m.league,
                              },
                              e
                            )
                          }
                          className={`flex items-center gap-1.5 min-w-0 hover:text-[#43f08a] cursor-pointer ${
                            m.isHome ? 'font-extrabold text-white' : 'text-neutral-300'
                          }`}
                        >
                          <span className="truncate max-w-[115px]">{m.homeTeam}</span>
                          <TeamBadge
                            name={m.homeTeam}
                            logoUrl={m.homeLogo}
                            teamId={m.homeTeamId}
                            size="sm"
                          />
                        </button>

                        <span className="px-2 py-0.5 rounded bg-[#101c2a] border border-[#1d3046] font-mono font-bold text-amber-400 text-[11px] shrink-0">
                          {m.status === 'LIVE'
                            ? `LIVE ${m.homeScore}-${m.awayScore}`
                            : m.time || 'VS'}
                        </span>

                        <button
                          type="button"
                          onClick={(e) =>
                            openTeamProfile(
                              {
                                teamId: m.awayTeamId,
                                teamName: m.awayTeam,
                                teamLogo: m.awayLogo,
                                leagueId: m.leagueId,
                                leagueName: m.league,
                              },
                              e
                            )
                          }
                          className={`flex items-center gap-1.5 min-w-0 hover:text-[#43f08a] cursor-pointer ${
                            !m.isHome ? 'font-extrabold text-white' : 'text-neutral-300'
                          }`}
                        >
                          <TeamBadge
                            name={m.awayTeam}
                            logoUrl={m.awayLogo}
                            teamId={m.awayTeamId}
                            size="sm"
                          />
                          <span className="truncate max-w-[115px]">{m.awayTeam}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* SECOND ROW: League Standings Preview + Home/Away Breakdown & Venue */}
          {(hasStandings || venue || teamStanding) && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {hasStandings && (
                <div
                  className={`${
                    venue || teamStanding ? 'lg:col-span-7' : 'lg:col-span-12'
                  } rounded-2xl border border-[#182434] bg-[#0b111a] p-5 flex flex-col justify-between shadow-xl space-y-4`}
                >
                  <div className="flex items-center justify-between border-b border-[#162232] pb-3 flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      {intel?.league?.name && (
                        <LeagueBadge
                          name={intel.league.name}
                          logoUrl={intel.league.logo || undefined}
                          size="sm"
                        />
                      )}
                      <h3 className="text-sm font-extrabold text-white">
                        {tt.leagueStandingsTitle} — {intel?.league?.name}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSubTab('standings')}
                      className="text-xs font-bold text-[#43f08a] hover:underline cursor-pointer"
                    >
                      {tt.viewFullTable}
                    </button>
                  </div>

                  {renderStandingsTable(true)}
                </div>
              )}

              {/* Right Column: Official Home vs Away Split + Stadium Card */}
              {(teamStanding || venue) && (
                <div
                  className={`${
                    hasStandings ? 'lg:col-span-5' : 'lg:col-span-12'
                  } flex flex-col justify-between gap-5`}
                >
                  {/* Home vs Away Split from Official Standings */}
                  {teamStanding?.home && teamStanding?.away && (
                    <div className="rounded-2xl border border-[#182434] bg-[#0b111a] p-5 space-y-3.5 shadow-xl">
                      <h3 className="text-sm font-extrabold text-white border-b border-[#162232] pb-2.5">
                        {tt.homeAwayTitle}
                      </h3>

                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="p-3.5 rounded-xl bg-[#080e16] border border-[#162232] space-y-1.5">
                          <div className="text-[10px] font-mono text-[#43f08a] uppercase font-bold">
                            🏠 {tt.homeRecord}
                          </div>
                          <div className="text-base font-black font-mono text-white">
                            {teamStanding.home.w}W - {teamStanding.home.d}D -{' '}
                            {teamStanding.home.l}L
                          </div>
                          <div className="text-[11px] font-mono text-[#8f9cae]">
                            {tt.goalsLabel}{' '}
                            <strong className="text-white">
                              {teamStanding.home.gf}:{teamStanding.home.ga}
                            </strong>{' '}
                            ({teamStanding.home.p} {tt.matchesUnit})
                          </div>
                        </div>

                        <div className="p-3.5 rounded-xl bg-[#080e16] border border-[#162232] space-y-1.5">
                          <div className="text-[10px] font-mono text-cyan-400 uppercase font-bold">
                            ✈️ {tt.awayRecord}
                          </div>
                          <div className="text-base font-black font-mono text-white">
                            {teamStanding.away.w}W - {teamStanding.away.d}D -{' '}
                            {teamStanding.away.l}L
                          </div>
                          <div className="text-[11px] font-mono text-[#8f9cae]">
                            {tt.goalsLabel}{' '}
                            <strong className="text-white">
                              {teamStanding.away.gf}:{teamStanding.away.ga}
                            </strong>{' '}
                            ({teamStanding.away.p} {tt.matchesUnit})
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Official Stadium & Venue Card (ONLY if API-Football provides venue) */}
                  {venue && (
                    <div className="rounded-2xl border border-[#182434] bg-[#0b111a] p-5 space-y-3 shadow-xl flex-1">
                      <div className="flex items-center justify-between border-b border-[#162232] pb-2.5">
                        <h3 className="text-sm font-extrabold text-white">
                          🏟️ {tt.clubStadium}
                        </h3>
                        {venue.surface && (
                          <span className="px-2 py-0.5 rounded bg-[#0f291e] border border-[#22c55e]/40 text-[10px] font-mono text-[#43f08a] uppercase">
                            {venue.surface}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                        {venue.image && (
                          <img
                            src={venue.image}
                            alt={venue.name}
                            loading="lazy"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                            className="w-full sm:w-32 h-24 rounded-xl object-cover border border-[#1e2d40] shrink-0"
                          />
                        )}
                        <div className="space-y-1 text-xs">
                          <div className="text-base font-extrabold text-white">
                            {venue.name}
                          </div>
                          {venue.city && (
                            <div className="text-[#8f9cae]">
                              📍 {venue.city}
                              {venue.address ? ` · ${venue.address}` : ''}
                            </div>
                          )}
                          {venue.capacity && (
                            <div className="text-neutral-300 font-mono pt-1">
                              👥 {tt.capacityLabel}{' '}
                              <strong className="text-[#43f08a]">
                                {venue.capacity.toLocaleString('en-US')}
                              </strong>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* FULL TEAM STATISTICS PANEL IN OVERVIEW (STRUCTURED EXECUTIVE DASHBOARD) */}
          {hasDetailedStats && detailedStats && (
            <div className="rounded-2xl border border-[#1a2e42] bg-[#0b111a] p-5 space-y-5 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#162232] pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-[#0f291e] border border-[#22c55e]/40 text-[10px] font-mono font-bold text-[#43f08a] uppercase">
                      API-FOOTBALL OFFICIAL ANALYTICS
                    </span>
                    <h3 className="text-base font-extrabold text-white">
                      📊 {language === 'bg' ? `Обобщено Табло и Пълна Статистика на ${teamName}` : `${teamName} — Structured Team Analytics Dashboard`}
                    </h3>
                  </div>
                  <p className="text-[11px] text-[#8f9cae] mt-0.5">
                    {language === 'bg'
                      ? 'Подредени по категории за моментален преглед (полета със стойност 0 или без данни са скрити автоматично)'
                      : 'Organized by category for instant discovery (fields with 0 or missing data are automatically hidden)'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCompareMode('teams');
                      setSubTab('compare');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#0f291e] hover:bg-[#153829] border border-[#22c55e]/50 text-xs font-extrabold text-[#43f08a] transition-colors cursor-pointer"
                  >
                    ⚔️ {language === 'bg' ? 'Сравни с друг отбор' : 'Compare vs Team'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubTab('stats')}
                    className="px-3 py-1.5 rounded-xl bg-[#0c1622] hover:bg-[#132234] border border-[#1f3247] text-xs font-bold text-cyan-300 transition-colors cursor-pointer"
                  >
                    {language === 'bg' ? 'Филтрирай по категории ›' : 'Filter by Category ›'}
                  </button>
                </div>
              </div>

              {(() => {
                const ds = detailedStats;
                const isBg = language === 'bg';
                const totalW = ds.wins || 0;
                const totalD = ds.draws || 0;
                const totalL = ds.losses || 0;
                const totalM = Math.max(1, ds.played || totalW + totalD + totalL || 1);
                const winPct = Math.round((totalW / totalM) * 100);
                const drawPct = Math.round((totalD / totalM) * 100);
                const lossPct = Math.max(0, 100 - winPct - drawPct);

                return (
                  <div className="space-y-5">
                    {/* 1. TOP 6 EXECUTIVE KPI SUMMARY STRIP WITH VISUAL BARS */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
                      {isPositiveStat(ds.played) && (
                        <div className="p-3.5 rounded-xl bg-[#080e16] border border-[#1a2b3d] flex flex-col justify-between gap-2">
                          <div className="text-[10px] font-mono font-bold text-[#8f9cae] uppercase">
                            🏆 {isBg ? 'МАЧОВЕ & БАЛАНС' : 'MATCHES & RECORD'}
                          </div>
                          <div className="flex items-baseline justify-between">
                            <span className="text-xl font-black font-mono text-white">
                              {ds.played} <span className="text-xs font-normal text-[#8f9cae]">{isBg ? 'мача' : 'm'}</span>
                            </span>
                            <span className="text-xs font-mono font-extrabold text-[#43f08a]">
                              {[
                                isPositiveStat(ds.wins) ? `${ds.wins}П` : '',
                                isPositiveStat(ds.draws) ? `${ds.draws}Р` : '',
                                isPositiveStat(ds.losses) ? `${ds.losses}З` : '',
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-[#111c2a] overflow-hidden flex">
                            {winPct > 0 && <div className="bg-[#22c55e]" style={{ width: `${winPct}%` }} />}
                            {drawPct > 0 && <div className="bg-[#64748b]" style={{ width: `${drawPct}%` }} />}
                            {lossPct > 0 && <div className="bg-[#ef4444]" style={{ width: `${lossPct}%` }} />}
                          </div>
                        </div>
                      )}

                      {(isPositiveStat(ds.goalsFor) || isPositiveStat(ds.goalsAgainst)) && (
                        <div className="p-3.5 rounded-xl bg-[#080e16] border border-[#22c55e]/30 flex flex-col justify-between gap-2">
                          <div className="text-[10px] font-mono font-bold text-[#43f08a] uppercase">
                            ⚽ {isBg ? 'ВКАРАНИ : ПРОПУСНАТИ' : 'GOALS FOR : AGAINST'}
                          </div>
                          <div className="flex items-baseline justify-between">
                            <span className="text-xl font-black font-mono text-white">
                              <span className="text-[#43f08a]">{ds.goalsFor}</span>
                              <span className="text-neutral-500 mx-1">:</span>
                              <span className="text-amber-300">{ds.goalsAgainst}</span>
                            </span>
                            <span className="text-[11px] font-mono text-[#8f9cae]">
                              {ds.avgGoalsFor} / {ds.avgGoalsAgainst} {isBg ? 'ср.' : 'avg'}
                            </span>
                          </div>
                          <div className="text-[10px] font-mono text-neutral-300 flex justify-between">
                            {isPositiveStat(ds.goalsForHome) && (
                              <span>🏠 {ds.goalsForHome}:{ds.goalsAgainstHome}</span>
                            )}
                            {isPositiveStat(ds.goalsForAway) && (
                              <span>✈️ {ds.goalsForAway}:{ds.goalsAgainstAway}</span>
                            )}
                          </div>
                        </div>
                      )}

                      {(isPositiveStat(ds.avgXgFor) || isPositiveStat(ds.avgXgAgainst)) && (
                        <div className="p-3.5 rounded-xl bg-[#080e16] border border-emerald-400/30 flex flex-col justify-between gap-2">
                          <div className="text-[10px] font-mono font-bold text-emerald-300 uppercase">
                            📈 {isBg ? 'ОЧАКВАНИ ГОЛОВЕ (xG / xGA)' : 'EXPECTED GOALS (xG / xGA)'}
                          </div>
                          <div className="flex items-baseline justify-between">
                            {isPositiveStat(ds.avgXgFor) && (
                              <span className="text-lg font-black font-mono text-[#43f08a]">
                                {ds.avgXgFor} <span className="text-[10px]">xG</span>
                              </span>
                            )}
                            {isPositiveStat(ds.avgXgAgainst) && (
                              <span className="text-sm font-bold font-mono text-amber-300">
                                {ds.avgXgAgainst} <span className="text-[10px]">xGA</span>
                              </span>
                            )}
                          </div>
                          {isPositiveStat(ds.xgForTotal) && (
                            <div className="text-[10px] font-mono text-[#8f9cae]">
                              {isBg ? 'Общо в извадката:' : 'Sample total:'} <strong className="text-white">{ds.xgForTotal} xG</strong>
                            </div>
                          )}
                        </div>
                      )}

                      {isPositiveStat(ds.avgShotsTotal) && (
                        <div className="p-3.5 rounded-xl bg-[#080e16] border border-cyan-400/30 flex flex-col justify-between gap-2">
                          <div className="text-[10px] font-mono font-bold text-cyan-300 uppercase">
                            🎯 {isBg ? 'УДАРИ СРЕДНО НА МАЧ' : 'SHOTS PER MATCH'}
                          </div>
                          <div className="flex items-baseline justify-between">
                            <span className="text-xl font-black font-mono text-white">
                              {ds.avgShotsTotal}
                            </span>
                            {isPositiveStat(ds.shotAccuracyPct) && (
                              <span className="px-1.5 py-0.5 rounded bg-[#0f291e] text-[#43f08a] font-mono text-[11px] font-extrabold">
                                {ds.shotAccuracyPct}% {isBg ? 'точност' : 'acc'}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] font-mono text-neutral-300 flex justify-between">
                            {isPositiveStat(ds.avgShotsOnTarget) && (
                              <span className="text-[#43f08a]">✓ {ds.avgShotsOnTarget} {isBg ? 'точни' : 'on'}</span>
                            )}
                            {isPositiveStat(ds.avgShotsOffTarget) && (
                              <span className="text-amber-300">✗ {ds.avgShotsOffTarget} {isBg ? 'неточни' : 'off'}</span>
                            )}
                          </div>
                        </div>
                      )}

                      {(isPositiveStat(ds.avgPossessionPct) || isPositiveStat(ds.avgPassesTotal)) && (
                        <div className="p-3.5 rounded-xl bg-[#080e16] border border-sky-400/30 flex flex-col justify-between gap-2">
                          <div className="text-[10px] font-mono font-bold text-sky-300 uppercase">
                            🧭 {isBg ? 'ПРИТЕЖАНИЕ & ПАСОВЕ' : 'POSSESSION & PASSES'}
                          </div>
                          <div className="flex items-baseline justify-between">
                            {isPositiveStat(ds.avgPossessionPct) && (
                              <span className="text-xl font-black font-mono text-sky-300">
                                {ds.avgPossessionPct}%
                              </span>
                            )}
                            {isPositiveStat(ds.avgPassesAccuracyPct) && (
                              <span className="text-xs font-mono font-bold text-[#43f08a]">
                                {ds.avgPassesAccuracyPct}% {isBg ? 'пасове' : 'pass'}
                              </span>
                            )}
                          </div>
                          {isPositiveStat(ds.avgPassesTotal) && (
                            <div className="text-[10px] font-mono text-[#8f9cae]">
                              {ds.avgPassesAccurate || ds.avgPassesTotal} / {ds.avgPassesTotal} {isBg ? 'паса ср./мач' : 'passes/m'}
                            </div>
                          )}
                        </div>
                      )}

                      {(isPositiveStat(ds.avgCornersFor) ||
                        isPositiveStat(ds.avgGoalkeeperSaves) ||
                        isPositiveStat(ds.avgFoulsCommitted)) && (
                        <div className="p-3.5 rounded-xl bg-[#080e16] border border-amber-400/30 flex flex-col justify-between gap-2">
                          <div className="text-[10px] font-mono font-bold text-amber-300 uppercase">
                            🚩 {isBg ? 'КОРНЕРИ, СПАСЯВАНИЯ & ФАЛОВЕ' : 'CORNERS, SAVES & FOULS'}
                          </div>
                          <div className="flex items-baseline justify-between text-xs font-mono">
                            {isPositiveStat(ds.avgCornersFor) && (
                              <span className="text-white font-black">
                                🚩 {ds.avgCornersFor}/{isBg ? 'м' : 'm'}
                              </span>
                            )}
                            {isPositiveStat(ds.avgGoalkeeperSaves) && (
                              <span className="text-cyan-300 font-bold">
                                🧤 {ds.avgGoalkeeperSaves}/{isBg ? 'м' : 'm'}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] font-mono text-neutral-300 flex justify-between">
                            {isPositiveStat(ds.avgFoulsCommitted) && (
                              <span>⚠️ {ds.avgFoulsCommitted} {isBg ? 'фала/м' : 'fouls/m'}</span>
                            )}
                            {isPositiveStat(ds.yellowCardsTotal) && (
                              <span className="text-yellow-300">🟨 {ds.yellowCardsTotal}</span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 2. 4 ORGANIZED THEMATIC CARDS WITH CLEAR PER-MATCH AND TOTAL COLUMNS */}
                    {(() => {
                      const attackRows = [
                        isPositiveStat(ds.played)
                          ? {
                              label: isBg ? 'Изиграни мачове (Баланс)' : 'Matches Played (Record)',
                              perMatch: [
                                isPositiveStat(ds.wins) ? `${ds.wins}W` : '',
                                isPositiveStat(ds.draws) ? `${ds.draws}D` : '',
                                isPositiveStat(ds.losses) ? `${ds.losses}L` : '',
                              ]
                                .filter(Boolean)
                                .join(' · '),
                              total: `${ds.played} ${isBg ? 'мача' : 'matches'}`,
                              accent: 'text-white',
                            }
                          : null,
                        isPositiveStat(ds.goalsFor)
                          ? {
                              label: isBg ? 'Вкарани голове' : 'Goals Scored',
                              perMatch: `${ds.avgGoalsFor} / ${isBg ? 'мач' : 'm'}`,
                              total: `${ds.goalsFor} ${isBg ? 'общо' : 'total'}`,
                              accent: 'text-[#43f08a]',
                            }
                          : null,
                        isPositiveStat(ds.goalsForHome + ds.goalsForAway)
                          ? {
                              label: isBg ? 'Вкарани голове (Домакин / Гост)' : 'Goals Scored (Home / Away)',
                              perMatch: isPositiveStat(ds.goalsForHome) ? `🏠 ${ds.goalsForHome}` : '',
                              total: isPositiveStat(ds.goalsForAway) ? `✈️ ${ds.goalsForAway}` : '',
                              accent: 'text-neutral-200',
                            }
                          : null,
                        isPositiveStat(ds.goalsAgainst)
                          ? {
                              label: isBg ? 'Пропуснати (Допуснати) голове' : 'Goals Conceded',
                              perMatch: `${ds.avgGoalsAgainst} / ${isBg ? 'мач' : 'm'}`,
                              total: `${ds.goalsAgainst} ${isBg ? 'общо' : 'total'}`,
                              accent: 'text-amber-300',
                            }
                          : null,
                        isPositiveStat(ds.goalsAgainstHome + ds.goalsAgainstAway)
                          ? {
                              label: isBg ? 'Пропуснати голове (Домакин / Гост)' : 'Goals Conceded (Home / Away)',
                              perMatch: isPositiveStat(ds.goalsAgainstHome) ? `🏠 ${ds.goalsAgainstHome}` : '',
                              total: isPositiveStat(ds.goalsAgainstAway) ? `✈️ ${ds.goalsAgainstAway}` : '',
                              accent: 'text-neutral-200',
                            }
                          : null,
                        isPositiveStat(ds.avgXgFor)
                          ? {
                              label: isBg ? 'Очаквани голове (xG)' : 'Expected Goals (xG)',
                              perMatch: `${ds.avgXgFor} xG/${isBg ? 'мач' : 'm'}`,
                              total: isPositiveStat(ds.xgForTotal) ? `${ds.xgForTotal} xG` : '',
                              accent: 'text-[#43f08a]',
                            }
                          : null,
                        isPositiveStat(ds.avgXgAgainst)
                          ? {
                              label: isBg ? 'Допуснати очаквани голове (xGA)' : 'Expected Goals Against (xGA)',
                              perMatch: `${ds.avgXgAgainst} xGA/${isBg ? 'мач' : 'm'}`,
                              total: isPositiveStat(ds.xgAgainstTotal) ? `${ds.xgAgainstTotal} xGA` : '',
                              accent: 'text-cyan-300',
                            }
                          : null,
                        isPositiveStat(ds.cleanSheets)
                          ? {
                              label: isBg ? 'Сухи мрежи (Без допуснат гол)' : 'Clean Sheets',
                              perMatch: '',
                              total: `${ds.cleanSheets}`,
                              accent: 'text-[#43f08a]',
                            }
                          : null,
                        isPositiveStat(ds.failedToScore)
                          ? {
                              label: isBg ? 'Мачове без отбелязан гол' : 'Failed to Score',
                              perMatch: '',
                              total: `${ds.failedToScore}`,
                              accent: 'text-neutral-300',
                            }
                          : null,
                        isPositiveStat(ds.penaltiesScored)
                          ? {
                              label: isBg ? 'Вкарани дузпи' : 'Penalties Scored',
                              perMatch: '',
                              total: `${ds.penaltiesScored}`,
                              accent: 'text-[#43f08a]',
                            }
                          : null,
                        isPositiveStat(ds.penaltiesMissed)
                          ? {
                              label: isBg ? 'Пропуснати дузпи' : 'Penalties Missed',
                              perMatch: '',
                              total: `${ds.penaltiesMissed}`,
                              accent: 'text-rose-400',
                            }
                          : null,
                      ].filter((r): r is NonNullable<typeof r> => r !== null);

                      const shotsRows = [
                        isPositiveStat(ds.shotsTotal)
                          ? {
                              label: isBg ? 'Общо удари' : 'Total Shots',
                              perMatch: `${ds.avgShotsTotal} / ${isBg ? 'мач' : 'm'}`,
                              total: `${ds.shotsTotal} ${isBg ? 'общо' : 'tot'}`,
                              accent: 'text-white',
                            }
                          : null,
                        isPositiveStat(ds.shotsOnTarget)
                          ? {
                              label: isBg ? 'Точни удари (в очертанията)' : 'Shots on Target',
                              perMatch: `${ds.avgShotsOnTarget} / ${isBg ? 'мач' : 'm'}`,
                              total: `${ds.shotsOnTarget} ${isBg ? 'общо' : 'tot'}`,
                              accent: 'text-[#43f08a]',
                            }
                          : null,
                        isPositiveStat(ds.shotsOffTarget)
                          ? {
                              label: isBg ? 'Неточни удари (извън вратата)' : 'Shots off Target',
                              perMatch: `${ds.avgShotsOffTarget} / ${isBg ? 'мач' : 'm'}`,
                              total: `${ds.shotsOffTarget} ${isBg ? 'общо' : 'tot'}`,
                              accent: 'text-amber-300',
                            }
                          : null,
                        isPositiveStat(ds.shotsBlocked)
                          ? {
                              label: isBg ? 'Блокирани удари' : 'Blocked Shots',
                              perMatch: `${ds.avgShotsBlocked} / ${isBg ? 'мач' : 'm'}`,
                              total: `${ds.shotsBlocked} ${isBg ? 'общо' : 'tot'}`,
                              accent: 'text-neutral-200',
                            }
                          : null,
                        isPositiveStat(ds.shotsInsideBox)
                          ? {
                              label: isBg ? 'Удари от наказателното поле' : 'Shots Inside Box',
                              perMatch: `${ds.avgShotsInsideBox} / ${isBg ? 'мач' : 'm'}`,
                              total: `${ds.shotsInsideBox} ${isBg ? 'общо' : 'tot'}`,
                              accent: 'text-cyan-300',
                            }
                          : null,
                        isPositiveStat(ds.shotsOutsideBox)
                          ? {
                              label: isBg ? 'Удари извън наказателното поле' : 'Shots Outside Box',
                              perMatch: `${ds.avgShotsOutsideBox} / ${isBg ? 'мач' : 'm'}`,
                              total: `${ds.shotsOutsideBox} ${isBg ? 'общо' : 'tot'}`,
                              accent: 'text-neutral-200',
                            }
                          : null,
                        isPositiveStat(ds.shotAccuracyPct)
                          ? {
                              label: isBg ? 'Точност на ударите (%)' : 'Shot Accuracy (%)',
                              perMatch: '',
                              total: `${ds.shotAccuracyPct}%`,
                              accent: 'text-[#43f08a]',
                            }
                          : null,
                      ].filter((r): r is NonNullable<typeof r> => r !== null);

                      const playRows = [
                        isPositiveStat(ds.avgPossessionPct)
                          ? {
                              label: isBg ? 'Притежание на топката (%)' : 'Ball Possession (%)',
                              perMatch: '',
                              total: `${ds.avgPossessionPct}%`,
                              accent: 'text-cyan-300',
                            }
                          : null,
                        isPositiveStat(ds.avgPassesTotal)
                          ? {
                              label: isBg ? 'Общо пасове' : 'Total Passes',
                              perMatch: `${ds.avgPassesTotal} / ${isBg ? 'мач' : 'm'}`,
                              total: ds.passesTotal.toLocaleString('en-US'),
                              accent: 'text-white',
                            }
                          : null,
                        isPositiveStat(ds.avgPassesAccurate)
                          ? {
                              label: isBg ? 'Точни пасове' : 'Accurate Passes',
                              perMatch: `${ds.avgPassesAccurate} / ${isBg ? 'мач' : 'm'}`,
                              total: ds.passesAccurate.toLocaleString('en-US'),
                              accent: 'text-[#43f08a]',
                            }
                          : null,
                        isPositiveStat(ds.avgPassesAccuracyPct)
                          ? {
                              label: isBg ? 'Точност на пасовете (%)' : 'Pass Accuracy (%)',
                              perMatch: '',
                              total: `${ds.avgPassesAccuracyPct}%`,
                              accent: 'text-[#43f08a]',
                            }
                          : null,
                        isPositiveStat(ds.cornersFor)
                          ? {
                              label: isBg ? 'Корнери ЗА отбора' : 'Corners For',
                              perMatch: `${ds.avgCornersFor} / ${isBg ? 'мач' : 'm'}`,
                              total: `${ds.cornersFor} ${isBg ? 'общо' : 'tot'}`,
                              accent: 'text-amber-300',
                            }
                          : null,
                        isPositiveStat(ds.cornersAgainst)
                          ? {
                              label: isBg ? 'Корнери ПРОТИВ отбора' : 'Corners Against',
                              perMatch: `${ds.avgCornersAgainst} / ${isBg ? 'мач' : 'm'}`,
                              total: `${ds.cornersAgainst} ${isBg ? 'общо' : 'tot'}`,
                              accent: 'text-neutral-300',
                            }
                          : null,
                        isPositiveStat(ds.offsides)
                          ? {
                              label: isBg ? 'Засади' : 'Offsides',
                              perMatch: `${ds.avgOffsides} / ${isBg ? 'мач' : 'm'}`,
                              total: `${ds.offsides} ${isBg ? 'общо' : 'tot'}`,
                              accent: 'text-neutral-300',
                            }
                          : null,
                      ].filter((r): r is NonNullable<typeof r> => r !== null);

                      const gkDisciplineRows = [
                        isPositiveStat(ds.goalkeeperSaves)
                          ? {
                              label: isBg ? 'Вратарски спасявания' : 'Goalkeeper Saves',
                              perMatch: `${ds.avgGoalkeeperSaves} / ${isBg ? 'мач' : 'm'}`,
                              total: `${ds.goalkeeperSaves} ${isBg ? 'общо' : 'tot'}`,
                              accent: 'text-cyan-300',
                            }
                          : null,
                        isPositiveStat(ds.goalsPrevented)
                          ? {
                              label: isBg ? 'Предотвратени голове (Goals Prevented)' : 'Goals Prevented',
                              perMatch: '',
                              total: `${ds.goalsPrevented}`,
                              accent: 'text-[#43f08a]',
                            }
                          : null,
                        isPositiveStat(ds.foulsCommitted)
                          ? {
                              label: isBg ? 'Извършени фалове' : 'Fouls Committed',
                              perMatch: `${ds.avgFoulsCommitted} / ${isBg ? 'мач' : 'm'}`,
                              total: `${ds.foulsCommitted} ${isBg ? 'общо' : 'tot'}`,
                              accent: 'text-amber-300',
                            }
                          : null,
                        isPositiveStat(ds.yellowCardsTotal)
                          ? {
                              label: isBg ? 'Жълти картони' : 'Yellow Cards',
                              perMatch: ds.avgYellowCards ? `${ds.avgYellowCards} / ${isBg ? 'мач' : 'm'}` : '',
                              total: `🟨 ${ds.yellowCardsTotal}`,
                              accent: 'text-yellow-400',
                            }
                          : null,
                        isPositiveStat(ds.redCardsTotal)
                          ? {
                              label: isBg ? 'Червени картони' : 'Red Cards',
                              perMatch: '',
                              total: `🟥 ${ds.redCardsTotal}`,
                              accent: 'text-rose-400',
                            }
                          : null,
                        isPositiveStat(ds.biggestStreakWins)
                          ? {
                              label: isBg ? 'Най-дълга серия от поредни победи' : 'Biggest Winning Streak',
                              perMatch: '',
                              total: `${ds.biggestStreakWins} ${isBg ? 'победи' : 'wins'}`,
                              accent: 'text-[#43f08a]',
                            }
                          : null,
                      ].filter((r): r is NonNullable<typeof r> => r !== null);

                      const cardsToRender = [
                        {
                          key: 'goals' as const,
                          title: isBg ? '⚽ 1. Голове, Пропуснати Голове & xG' : '⚽ 1. Goals, Conceded & xG',
                          border: 'border-[#22c55e]/35',
                          headerBg: 'bg-[#0b1f18]',
                          rows: attackRows,
                        },
                        {
                          key: 'shots' as const,
                          title: isBg ? '🎯 2. Удари (Точни, Неточни & Позиция)' : '🎯 2. Shots (On/Off Target & Box)',
                          border: 'border-cyan-400/35',
                          headerBg: 'bg-[#0b1b26]',
                          rows: shotsRows,
                        },
                        {
                          key: 'control' as const,
                          title: isBg ? '🧭 3. Притежание, Пасове & Корнери' : '🧭 3. Possession, Passes & Corners',
                          border: 'border-sky-400/35',
                          headerBg: 'bg-[#0c1824]',
                          rows: playRows,
                        },
                        {
                          key: 'discipline' as const,
                          title: isBg ? '🧤 4. Вратар, Фалове & Картони' : '🧤 4. Goalkeeper, Fouls & Cards',
                          border: 'border-amber-400/35',
                          headerBg: 'bg-[#19150d]',
                          rows: gkDisciplineRows,
                        },
                      ].filter((c) => c.rows.length > 0);

                      return (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {cardsToRender.map((card) => (
                            <div
                              key={card.key}
                              className={`rounded-xl bg-[#080e16] border ${card.border} overflow-hidden flex flex-col`}
                            >
                              <div className={`${card.headerBg} px-4 py-2.5 border-b border-[#162232] flex items-center justify-between`}>
                                <h4 className="text-xs font-extrabold text-white uppercase tracking-wide">
                                  {card.title}
                                </h4>
                                <div className="flex items-center gap-3 text-[10px] font-mono text-[#8f9cae]">
                                  <span>{isBg ? 'СР./МАЧ' : 'AVG/M'}</span>
                                  <span>·</span>
                                  <span>{isBg ? 'ОБЩО' : 'TOTAL'}</span>
                                </div>
                              </div>
                              <div className="p-3.5 divide-y divide-[#131e2c]">
                                {card.rows.map((r, rIdx) => (
                                  <div
                                    key={rIdx}
                                    className="py-2 flex items-center justify-between gap-2 text-xs"
                                  >
                                    <span className="text-neutral-300 font-medium">{r.label}</span>
                                    <div className="flex items-center gap-2 shrink-0 font-mono">
                                      {r.perMatch && (
                                        <span className="px-2 py-0.5 rounded bg-[#101c2a] border border-[#1d3046] text-[11px] font-bold text-neutral-200">
                                          {r.perMatch}
                                        </span>
                                      )}
                                      {r.total && (
                                        <span className={`font-black text-xs ${r.accent}`}>
                                          {r.total}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    })()}

                    {/* 3. Minute-by-Minute Goal Breakdown & Tactical Formations (ONLY if non-empty) */}
                    {(ds.goalsForByMinute.length > 0 ||
                      ds.goalsAgainstByMinute.length > 0 ||
                      ds.formations.length > 0) && (
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                        {ds.goalsForByMinute.length > 0 && (
                          <div className="rounded-xl bg-[#080e16] border border-[#162232] p-4 space-y-2.5">
                            <h4 className="text-xs font-extrabold text-[#43f08a] uppercase">
                              ⏱️ {isBg ? 'Вкарани голове по минути' : 'Goals Scored by Minute'}
                            </h4>
                            <div className="space-y-2">
                              {ds.goalsForByMinute.map((b) => (
                                <div key={b.period} className="space-y-1">
                                  <div className="flex justify-between text-[11px] font-mono">
                                    <span className="text-neutral-300">{b.period}</span>
                                    <span className="text-[#43f08a] font-bold">
                                      {b.total} {isBg ? 'гола' : 'goals'} {b.percentage ? `(${b.percentage})` : ''}
                                    </span>
                                  </div>
                                  <div className="h-1.5 rounded-full bg-[#111c29] overflow-hidden">
                                    <div
                                      className="h-full bg-[#43f08a] rounded-full"
                                      style={{
                                        width: b.percentage && b.percentage.includes('%') ? b.percentage : `${Math.min(100, b.total * 12)}%`,
                                      }}
                                    />
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {ds.goalsAgainstByMinute.length > 0 && (
                          <div className="rounded-xl bg-[#080e16] border border-[#162232] p-4 space-y-2.5">
                            <h4 className="text-xs font-extrabold text-amber-300 uppercase">
                              ⏱️ {isBg ? 'Пропуснати голове по минути' : 'Goals Conceded by Minute'}
                            </h4>
                            <div className="space-y-2">
                              {ds.goalsAgainstByMinute.map((b) => (
                                <div key={b.period} className="space-y-1">
                                  <div className="flex justify-between text-[11px] font-mono">
                                    <span className="text-neutral-300">{b.period}</span>
                                    <span className="text-amber-300 font-bold">
                                      {b.total} {isBg ? 'гола' : 'goals'} {b.percentage ? `(${b.percentage})` : ''}
                                    </span>
                                  </div>
                                  <div className="h-1.5 rounded-full bg-[#111c29] overflow-hidden">
                                    <div
                                      className="h-full bg-amber-400 rounded-full"
                                      style={{
                                        width: b.percentage && b.percentage.includes('%') ? b.percentage : `${Math.min(100, b.total * 12)}%`,
                                      }}
                                    />
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {ds.formations.length > 0 && (
                          <div className="rounded-xl bg-[#080e16] border border-[#162232] p-4 space-y-2.5">
                            <h4 className="text-xs font-extrabold text-cyan-300 uppercase">
                              ♟️ {isBg ? 'Използвани тактически схеми' : 'Tactical Formations Used'}
                            </h4>
                            <div className="flex flex-wrap gap-2 pt-1">
                              {ds.formations.map((f) => (
                                <div
                                  key={f.formation}
                                  className="px-3 py-2 rounded-lg bg-[#0d1724] border border-cyan-400/30 flex items-center gap-2"
                                >
                                  <span className="font-mono font-black text-white text-xs">
                                    {f.formation}
                                  </span>
                                  <span className="text-[10px] font-mono text-cyan-300">
                                    ({f.played} {isBg ? 'мача' : 'm'})
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {/* THIRD ROW: Official Squad Leaders & Preview with Non-Zero Player Stats */}
          {hasSquad && (
            <div className="rounded-2xl border border-[#182434] bg-[#0b111a] p-5 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-[#162232] pb-3 flex-wrap gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-white">
                    👕 {tt.officialClubSquad} ({squad.length})
                  </h3>
                  <p className="text-[11px] text-[#8f9cae]">
                    {tt.registeredPlayersSub}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCompareMode('players');
                      setSubTab('compare');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#0f291e] border border-[#22c55e]/40 text-xs font-bold text-[#43f08a] hover:bg-[#153829] cursor-pointer"
                  >
                    ⚔️ {language === 'bg' ? 'Сравни играч с играч' : 'Compare Players'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubTab('squad')}
                    className="px-3 py-1.5 rounded-xl bg-[#22c55e] text-[#04130b] text-xs font-extrabold cursor-pointer"
                  >
                    {tt.viewAllPlayers}
                  </button>
                </div>
              </div>

              {/* Instant Top 6 Squad Leaders Strip */}
              {renderSquadTopLeadersStrip()}
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB: FULL TEAM STATISTICS (ORGANIZED WITH CATEGORY FILTERS)         */}
      {/* =================================================================== */}
      {!loading && subTab === 'stats' && hasDetailedStats && detailedStats && (
        <div className="rounded-2xl border border-[#1a2e42] bg-[#0b111a] p-5 space-y-5 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#162232] pb-3">
            <div>
              <h3 className="text-base font-extrabold text-white">
                📊 {language === 'bg' ? `${teamName} — Структурирана Статистика по Категории` : `${teamName} — Structured Statistics by Category`}
              </h3>
              <p className="text-xs text-[#8f9cae]">
                {language === 'bg'
                  ? 'Избери категория по-долу за бърз фокус или прегледай 4-те подредени панела едновременно (графи без данни са скрити)'
                  : 'Select a category below for quick focus or view all 4 structured panels simultaneously (zero/missing fields are hidden)'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setCompareMode('teams');
                setSubTab('compare');
              }}
              className="px-3.5 py-2 rounded-xl bg-[#22c55e] text-[#04130b] text-xs font-extrabold cursor-pointer"
            >
              ⚔️ {language === 'bg' ? 'Сравни с друг отбор' : 'Compare with Another Team'}
            </button>
          </div>

          {/* Quick Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              { key: 'all' as const, label: language === 'bg' ? '📋 Всички категории' : '📋 All Categories' },
              { key: 'goals' as const, label: language === 'bg' ? '⚽ Голове, Пропуснати & xG' : '⚽ Goals, Conceded & xG' },
              { key: 'shots' as const, label: language === 'bg' ? '🎯 Удари (Точни & Неточни)' : '🎯 Shots (On & Off Target)' },
              { key: 'control' as const, label: language === 'bg' ? '🧭 Притежание, Пасове & Корнери' : '🧭 Possession, Passes & Corners' },
              { key: 'discipline' as const, label: language === 'bg' ? '🧤 Вратар, Фалове & Картони' : '🧤 Goalkeeper, Fouls & Cards' },
              { key: 'tactics' as const, label: language === 'bg' ? '⏱️ Голове по минути & Схеми' : '⏱️ By Minute & Formations' },
            ].map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => setStatsCategoryFilter(cat.key)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                  statsCategoryFilter === cat.key
                    ? 'bg-[#22c55e] text-[#04130b] shadow-md'
                    : 'bg-[#080e16] border border-[#162232] text-[#8f9cae] hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {(() => {
            const ds = detailedStats;
            const isBg = language === 'bg';

            const sections = [
              {
                key: 'goals' as const,
                title: isBg ? '⚽ Голове, Пропуснати Голове, xG & Резултати' : '⚽ Goals, Conceded, xG & Results',
                border: 'border-[#22c55e]/40',
                headerBg: 'bg-[#0b1f18]',
                items: [
                  { label: isBg ? 'Изиграни мачове (П-Р-З)' : 'Matches Played (W-D-L)', val: ds.played, perMatch: `${ds.wins}W · ${ds.draws}D · ${ds.losses}L`, total: `${ds.played} ${isBg ? 'мача' : 'm'}`, accent: 'text-white' },
                  { label: isBg ? 'Вкарани голове' : 'Goals Scored', val: ds.goalsFor, perMatch: `${ds.avgGoalsFor} / ${isBg ? 'мач' : 'm'}`, total: `${ds.goalsFor}`, accent: 'text-[#43f08a]' },
                  { label: isBg ? 'Вкарани голове (Домакин / Гост)' : 'Goals Scored (Home / Away)', val: ds.goalsForHome + ds.goalsForAway, perMatch: `🏠 ${ds.goalsForHome}`, total: `✈️ ${ds.goalsForAway}`, accent: 'text-neutral-200' },
                  { label: isBg ? 'Пропуснати голове' : 'Goals Conceded', val: ds.goalsAgainst, perMatch: `${ds.avgGoalsAgainst} / ${isBg ? 'мач' : 'm'}`, total: `${ds.goalsAgainst}`, accent: 'text-amber-300' },
                  { label: isBg ? 'Пропуснати голове (Домакин / Гост)' : 'Goals Conceded (Home / Away)', val: ds.goalsAgainstHome + ds.goalsAgainstAway, perMatch: `🏠 ${ds.goalsAgainstHome}`, total: `✈️ ${ds.goalsAgainstAway}`, accent: 'text-neutral-200' },
                  { label: isBg ? 'Очаквани голове (xG)' : 'Expected Goals (xG)', val: ds.avgXgFor, perMatch: `${ds.avgXgFor} xG/${isBg ? 'мач' : 'm'}`, total: ds.xgForTotal ? `${ds.xgForTotal} xG` : '', accent: 'text-[#43f08a]' },
                  { label: isBg ? 'Допуснати очаквани голове (xGA)' : 'Expected Goals Against (xGA)', val: ds.avgXgAgainst, perMatch: `${ds.avgXgAgainst} xGA/${isBg ? 'мач' : 'm'}`, total: ds.xgAgainstTotal ? `${ds.xgAgainstTotal} xGA` : '', accent: 'text-cyan-300' },
                  { label: isBg ? 'Сухи мрежи (Clean Sheets)' : 'Clean Sheets', val: ds.cleanSheets, perMatch: '', total: `${ds.cleanSheets}`, accent: 'text-[#43f08a]' },
                  { label: isBg ? 'Мачове без отбелязан гол' : 'Failed to Score', val: ds.failedToScore, perMatch: '', total: `${ds.failedToScore}`, accent: 'text-neutral-300' },
                  { label: isBg ? 'Вкарани дузпи' : 'Penalties Scored', val: ds.penaltiesScored, perMatch: '', total: `${ds.penaltiesScored}`, accent: 'text-[#43f08a]' },
                  { label: isBg ? 'Пропуснати дузпи' : 'Penalties Missed', val: ds.penaltiesMissed, perMatch: '', total: `${ds.penaltiesMissed}`, accent: 'text-rose-400' },
                ].filter((it) => isPositiveStat(it.val)),
              },
              {
                key: 'shots' as const,
                title: isBg ? '🎯 Удари (Общо, Точни, Неточни, Блокирани & Позиция)' : '🎯 Shots (Total, On Target, Off Target & Box)',
                border: 'border-cyan-400/40',
                headerBg: 'bg-[#0b1b26]',
                items: [
                  { label: isBg ? 'Общо удари' : 'Total Shots', val: ds.avgShotsTotal, perMatch: `${ds.avgShotsTotal} / ${isBg ? 'мач' : 'm'}`, total: `${ds.shotsTotal} ${isBg ? 'общо' : 'tot'}`, accent: 'text-white' },
                  { label: isBg ? 'Точни удари (в очертанията)' : 'Shots on Target', val: ds.avgShotsOnTarget, perMatch: `${ds.avgShotsOnTarget} / ${isBg ? 'мач' : 'm'}`, total: `${ds.shotsOnTarget} ${isBg ? 'общо' : 'tot'}`, accent: 'text-[#43f08a]' },
                  { label: isBg ? 'Неточни удари (извън вратата)' : 'Shots off Target', val: ds.avgShotsOffTarget, perMatch: `${ds.avgShotsOffTarget} / ${isBg ? 'мач' : 'm'}`, total: `${ds.shotsOffTarget} ${isBg ? 'общо' : 'tot'}`, accent: 'text-amber-300' },
                  { label: isBg ? 'Блокирани удари' : 'Blocked Shots', val: ds.avgShotsBlocked, perMatch: `${ds.avgShotsBlocked} / ${isBg ? 'мач' : 'm'}`, total: `${ds.shotsBlocked} ${isBg ? 'общо' : 'tot'}`, accent: 'text-neutral-200' },
                  { label: isBg ? 'Удари от наказателното поле' : 'Shots Inside Box', val: ds.avgShotsInsideBox, perMatch: `${ds.avgShotsInsideBox} / ${isBg ? 'мач' : 'm'}`, total: `${ds.shotsInsideBox} ${isBg ? 'общо' : 'tot'}`, accent: 'text-cyan-300' },
                  { label: isBg ? 'Удари извън наказателното поле' : 'Shots Outside Box', val: ds.avgShotsOutsideBox, perMatch: `${ds.avgShotsOutsideBox} / ${isBg ? 'мач' : 'm'}`, total: `${ds.shotsOutsideBox} ${isBg ? 'общо' : 'tot'}`, accent: 'text-neutral-200' },
                  { label: isBg ? 'Точност на ударите (%)' : 'Shot Accuracy (%)', val: ds.shotAccuracyPct, perMatch: '', total: `${ds.shotAccuracyPct}%`, accent: 'text-[#43f08a]' },
                ].filter((it) => isPositiveStat(it.val)),
              },
              {
                key: 'control' as const,
                title: isBg ? '🧭 Притежание на топката, Пасове, Корнери & Засади' : '🧭 Ball Possession, Passes, Corners & Offsides',
                border: 'border-sky-400/40',
                headerBg: 'bg-[#0c1824]',
                items: [
                  { label: isBg ? 'Средно притежание на топката (%)' : 'Average Ball Possession (%)', val: ds.avgPossessionPct, perMatch: '', total: `${ds.avgPossessionPct}%`, accent: 'text-cyan-300' },
                  { label: isBg ? 'Общо пасове' : 'Total Passes', val: ds.avgPassesTotal, perMatch: `${ds.avgPassesTotal} / ${isBg ? 'мач' : 'm'}`, total: ds.passesTotal.toLocaleString('en-US'), accent: 'text-white' },
                  { label: isBg ? 'Точни пасове' : 'Accurate Passes', val: ds.avgPassesAccurate, perMatch: `${ds.avgPassesAccurate} / ${isBg ? 'мач' : 'm'}`, total: ds.passesAccurate.toLocaleString('en-US'), accent: 'text-[#43f08a]' },
                  { label: isBg ? 'Точност на пасовете (%)' : 'Pass Accuracy (%)', val: ds.avgPassesAccuracyPct, perMatch: '', total: `${ds.avgPassesAccuracyPct}%`, accent: 'text-[#43f08a]' },
                  { label: isBg ? 'Корнери ЗА отбора' : 'Corners For', val: ds.avgCornersFor, perMatch: `${ds.avgCornersFor} / ${isBg ? 'мач' : 'm'}`, total: `${ds.cornersFor} ${isBg ? 'общо' : 'tot'}`, accent: 'text-amber-300' },
                  { label: isBg ? 'Корнери ПРОТИВ отбора' : 'Corners Against', val: ds.avgCornersAgainst, perMatch: `${ds.avgCornersAgainst} / ${isBg ? 'мач' : 'm'}`, total: `${ds.cornersAgainst} ${isBg ? 'общо' : 'tot'}`, accent: 'text-neutral-300' },
                  { label: isBg ? 'Засади' : 'Offsides', val: ds.avgOffsides, perMatch: `${ds.avgOffsides} / ${isBg ? 'мач' : 'm'}`, total: `${ds.offsides} ${isBg ? 'общо' : 'tot'}`, accent: 'text-neutral-300' },
                ].filter((it) => isPositiveStat(it.val)),
              },
              {
                key: 'discipline' as const,
                title: isBg ? '🧤 Вратарски Спасявания, Фалове, Картони & Серии' : '🧤 Goalkeeper Saves, Fouls, Cards & Streaks',
                border: 'border-amber-400/40',
                headerBg: 'bg-[#19150d]',
                items: [
                  { label: isBg ? 'Вратарски спасявания' : 'Goalkeeper Saves', val: ds.avgGoalkeeperSaves, perMatch: `${ds.avgGoalkeeperSaves} / ${isBg ? 'мач' : 'm'}`, total: `${ds.goalkeeperSaves} ${isBg ? 'общо' : 'tot'}`, accent: 'text-cyan-300' },
                  { label: isBg ? 'Предотвратени голове (Goals Prevented)' : 'Goals Prevented', val: ds.goalsPrevented, perMatch: '', total: `${ds.goalsPrevented}`, accent: 'text-[#43f08a]' },
                  { label: isBg ? 'Извършени фалове' : 'Fouls Committed', val: ds.avgFoulsCommitted, perMatch: `${ds.avgFoulsCommitted} / ${isBg ? 'мач' : 'm'}`, total: `${ds.foulsCommitted} ${isBg ? 'общо' : 'tot'}`, accent: 'text-amber-300' },
                  { label: isBg ? 'Жълти картони' : 'Yellow Cards', val: ds.yellowCardsTotal, perMatch: ds.avgYellowCards ? `${ds.avgYellowCards} / ${isBg ? 'мач' : 'm'}` : '', total: `🟨 ${ds.yellowCardsTotal}`, accent: 'text-yellow-400' },
                  { label: isBg ? 'Червени картони' : 'Red Cards', val: ds.redCardsTotal, perMatch: '', total: `🟥 ${ds.redCardsTotal}`, accent: 'text-rose-400' },
                  { label: isBg ? 'Най-дълга серия от поредни победи' : 'Biggest Winning Streak', val: ds.biggestStreakWins, perMatch: '', total: `${ds.biggestStreakWins} ${isBg ? 'победи' : 'wins'}`, accent: 'text-[#43f08a]' },
                ].filter((it) => isPositiveStat(it.val)),
              },
            ].filter(
              (sec) =>
                sec.items.length > 0 &&
                (statsCategoryFilter === 'all' || statsCategoryFilter === sec.key)
            );

            const showTactics =
              (statsCategoryFilter === 'all' || statsCategoryFilter === 'tactics') &&
              (ds.goalsForByMinute.length > 0 ||
                ds.goalsAgainstByMinute.length > 0 ||
                ds.formations.length > 0);

            return (
              <div className="space-y-4">
                {sections.length > 0 && (
                  <div
                    className={`grid grid-cols-1 ${
                      sections.length > 1 ? 'md:grid-cols-2' : ''
                    } gap-4`}
                  >
                    {sections.map((sec) => (
                      <div
                        key={sec.key}
                        className={`rounded-xl bg-[#080e16] border ${sec.border} overflow-hidden`}
                      >
                        <div className={`${sec.headerBg} px-4 py-3 border-b border-[#162232] flex items-center justify-between`}>
                          <h4 className="text-xs font-extrabold text-white uppercase tracking-wide">
                            {sec.title}
                          </h4>
                          <div className="flex items-center gap-3 text-[10px] font-mono text-[#8f9cae]">
                            <span>{isBg ? 'СРЕДНО / МАЧ' : 'PER MATCH'}</span>
                            <span>·</span>
                            <span>{isBg ? 'ОБЩО' : 'TOTAL'}</span>
                          </div>
                        </div>
                        <div className="p-4 divide-y divide-[#131e2c]">
                          {sec.items.map((it, idx) => (
                            <div
                              key={idx}
                              className="py-2.5 flex items-center justify-between gap-3 text-xs"
                            >
                              <span className="text-neutral-200 font-semibold">{it.label}</span>
                              <div className="flex items-center gap-2.5 font-mono shrink-0">
                                {it.perMatch && (
                                  <span className="px-2.5 py-0.5 rounded bg-[#101c2a] border border-[#1d3046] text-[11px] font-bold text-neutral-200">
                                    {it.perMatch}
                                  </span>
                                )}
                                {it.total && (
                                  <span className={`text-sm font-black ${it.accent}`}>
                                    {it.total}
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {showTactics && (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    {ds.goalsForByMinute.length > 0 && (
                      <div className="rounded-xl bg-[#080e16] border border-[#162232] p-4 space-y-2.5">
                        <h4 className="text-xs font-extrabold text-[#43f08a] uppercase">
                          ⏱️ {isBg ? 'Вкарани голове по минути' : 'Goals Scored by Minute'}
                        </h4>
                        <div className="space-y-2">
                          {ds.goalsForByMinute.map((b) => (
                            <div key={b.period} className="space-y-1">
                              <div className="flex justify-between text-[11px] font-mono">
                                <span className="text-neutral-300">{b.period}</span>
                                <span className="text-[#43f08a] font-bold">
                                  {b.total} {isBg ? 'гола' : 'goals'} {b.percentage ? `(${b.percentage})` : ''}
                                </span>
                              </div>
                              <div className="h-1.5 rounded-full bg-[#111c29] overflow-hidden">
                                <div
                                  className="h-full bg-[#43f08a] rounded-full"
                                  style={{
                                    width: b.percentage && b.percentage.includes('%') ? b.percentage : `${Math.min(100, b.total * 12)}%`,
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {ds.goalsAgainstByMinute.length > 0 && (
                      <div className="rounded-xl bg-[#080e16] border border-[#162232] p-4 space-y-2.5">
                        <h4 className="text-xs font-extrabold text-amber-300 uppercase">
                          ⏱️ {isBg ? 'Пропуснати голове по минути' : 'Goals Conceded by Minute'}
                        </h4>
                        <div className="space-y-2">
                          {ds.goalsAgainstByMinute.map((b) => (
                            <div key={b.period} className="space-y-1">
                              <div className="flex justify-between text-[11px] font-mono">
                                <span className="text-neutral-300">{b.period}</span>
                                <span className="text-amber-300 font-bold">
                                  {b.total} {isBg ? 'гола' : 'goals'} {b.percentage ? `(${b.percentage})` : ''}
                                </span>
                              </div>
                              <div className="h-1.5 rounded-full bg-[#111c29] overflow-hidden">
                                <div
                                  className="h-full bg-amber-400 rounded-full"
                                  style={{
                                    width: b.percentage && b.percentage.includes('%') ? b.percentage : `${Math.min(100, b.total * 12)}%`,
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {ds.formations.length > 0 && (
                      <div className="rounded-xl bg-[#080e16] border border-[#162232] p-4 space-y-2.5">
                        <h4 className="text-xs font-extrabold text-cyan-300 uppercase">
                          ♟️ {isBg ? 'Използвани тактически схеми' : 'Tactical Formations Used'}
                        </h4>
                        <div className="flex flex-wrap gap-2 pt-1">
                          {ds.formations.map((f) => (
                            <div
                              key={f.formation}
                              className="px-3 py-2 rounded-lg bg-[#0d1724] border border-cyan-400/30 flex items-center gap-2"
                            >
                              <span className="font-mono font-black text-white text-xs">
                                {f.formation}
                              </span>
                              <span className="text-[10px] font-mono text-cyan-300">
                                ({f.played} {isBg ? 'мача' : 'm'})
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB: TEAM VS TEAM & PLAYER VS PLAYER HEAD-TO-HEAD COMPARATOR        */}
      {/* =================================================================== */}
      {!loading && subTab === 'compare' && (
        <div className="rounded-2xl border border-[#1a2e42] bg-[#0b111a] p-5 space-y-5 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#162232] pb-4">
            <div>
              <h3 className="text-base font-extrabold text-white">
                ⚔️ {language === 'bg' ? 'Интерактивно Сравнение: Отбор vs Отбор & Играч vs Играч' : 'Head-to-Head Comparator: Team vs Team & Player vs Player'}
              </h3>
              <p className="text-xs text-[#8f9cae]">
                {language === 'bg'
                  ? 'Сравни рамо до рамо всички реални показатели от API-Football (графи без информация се скриват автоматично)'
                  : 'Compare side-by-side all real API-Football metrics (fields without data are automatically hidden)'}
              </p>
            </div>

            <div className="flex items-center gap-2 bg-[#080e16] p-1 rounded-xl border border-[#162232]">
              <button
                type="button"
                onClick={() => setCompareMode('teams')}
                className={`px-3.5 py-2 rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${
                  compareMode === 'teams'
                    ? 'bg-[#22c55e] text-[#04130b]'
                    : 'text-[#8f9cae] hover:text-white'
                }`}
              >
                🛡️ {language === 'bg' ? 'Отбор vs Отбор' : 'Team vs Team'}
              </button>
              <button
                type="button"
                onClick={() => setCompareMode('players')}
                className={`px-3.5 py-2 rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${
                  compareMode === 'players'
                    ? 'bg-[#22c55e] text-[#04130b]'
                    : 'text-[#8f9cae] hover:text-white'
                }`}
              >
                👕 {language === 'bg' ? 'Играч vs Играч' : 'Player vs Player'}
              </button>
            </div>
          </div>

          {/* MODE 1: TEAM VS TEAM COMPARISON */}
          {compareMode === 'teams' && (
            <div className="space-y-5">
              {/* Opponent Team Selector (From Current League Standings OR Global Search) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 p-4 rounded-xl bg-[#080e16] border border-[#162232]">
                <div>
                  <label className="text-[11px] font-mono text-[#43f08a] uppercase font-bold block mb-1.5">
                    1. {language === 'bg' ? 'Избери отбор от същото първенство:' : 'Select a club from the same league:'}
                  </label>
                  <select
                    value={compareOpponentIntel?.team?.id || ''}
                    onChange={(e) => {
                      const chosenId = Number(e.target.value);
                      const row = standings.find((r) => r.teamId === chosenId);
                      if (row) {
                        loadComparisonOpponentTeam(row.teamId, row.club);
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[#0b131e] border border-[#1e3045] text-xs font-bold text-white focus:outline-none focus:border-[#43f08a]"
                  >
                    <option value="">
                      {language === 'bg' ? '-- Избери отбор от класирането --' : '-- Choose team from league --'}
                    </option>
                    {standings
                      .filter(
                        (r) =>
                          (teamId ? r.teamId !== teamId : true) &&
                          r.club.toLowerCase() !== teamName.toLowerCase()
                      )
                      .map((r) => (
                        <option key={r.rank} value={r.teamId || r.club}>
                          #{r.rank} {r.club} ({r.pts} pts)
                        </option>
                      ))}
                  </select>
                </div>

                <div className="relative">
                  <label className="text-[11px] font-mono text-cyan-300 uppercase font-bold block mb-1.5">
                    2. {language === 'bg' ? 'Или потърси всеки друг отбор в света по име:' : 'Or search any club worldwide by name:'}
                  </label>
                  <input
                    type="text"
                    value={compareTeamQuery}
                    onChange={(e) => setCompareTeamQuery(e.target.value)}
                    placeholder={
                      language === 'bg'
                        ? '🔍 Напиши отбор (напр. Arsenal, Real Madrid, Bayern)...'
                        : '🔍 Type club name (e.g. Arsenal, Real Madrid, Bayern)...'
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#0b131e] border border-[#1e3045] text-xs text-white placeholder-[#8f9cae] focus:outline-none focus:border-cyan-400"
                  />
                  {compareTeamSearching && (
                    <div className="text-[11px] text-cyan-300 font-mono mt-1">
                      {language === 'bg' ? 'Търсене на отбори...' : 'Searching clubs...'}
                    </div>
                  )}
                  {compareTeamSearchResults.length > 0 && (
                    <div className="absolute left-0 right-0 top-full mt-1 z-30 rounded-xl bg-[#08111c] border border-cyan-400/50 shadow-2xl max-h-56 overflow-y-auto divide-y divide-[#142234]">
                      {compareTeamSearchResults.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => loadComparisonOpponentTeam(t.id, t.name)}
                          className="w-full px-3 py-2 text-left hover:bg-[#102033] flex items-center justify-between gap-2 text-xs cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <img src={t.logo} alt={t.name} className="w-5 h-5 object-contain" />
                            <span className="font-bold text-white">{t.name}</span>
                          </div>
                          {t.country && <span className="text-[10px] text-[#8f9cae]">{t.country}</span>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {compareOpponentLoading && (
                <div className="p-8 text-center text-xs font-mono text-cyan-300">
                  {language === 'bg'
                    ? 'Зареждане на пълната статистика за втория отбор...'
                    : 'Loading full statistics for comparison team...'}
                </div>
              )}

              {!compareOpponentLoading && detailedStats && compareOpponentIntel?.detailedTeamStats && (
                <div className="space-y-4">
                  {/* Header vs Header */}
                  <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-gradient-to-r from-[#091c16] via-[#0a1420] to-[#0a1a28] border border-[#1d3147]">
                    <div className="flex items-center gap-3">
                      <TeamBadge name={teamName} logoUrl={teamLogo} teamId={teamId} size="md" />
                      <div>
                        <div className="text-sm sm:text-base font-black text-[#43f08a]">
                          {teamName}
                        </div>
                        {intel?.league?.name && (
                          <div className="text-[11px] text-[#8f9cae]">{intel.league.name}</div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-3 text-right">
                      <div>
                        <div className="text-sm sm:text-base font-black text-cyan-300">
                          {compareOpponentIntel.team?.name}
                        </div>
                        {compareOpponentIntel.league?.name && (
                          <div className="text-[11px] text-[#8f9cae]">
                            {compareOpponentIntel.league.name}
                          </div>
                        )}
                      </div>
                      <TeamBadge
                        name={compareOpponentIntel.team?.name || 'Team B'}
                        logoUrl={compareOpponentIntel.team?.logo}
                        teamId={compareOpponentIntel.team?.id}
                        size="md"
                      />
                    </div>
                  </div>

                  {/* Side-by-side comparison bars (strictly hiding rows where both teams have 0 or null) */}
                  {(() => {
                    const a = detailedStats;
                    const b = compareOpponentIntel.detailedTeamStats!;
                    const isBg = language === 'bg';

                    const metrics: Array<{
                      label: string;
                      valA: number | null | undefined;
                      valB: number | null | undefined;
                      suffix?: string;
                      lowerIsBetter?: boolean;
                    }> = [
                      { label: isBg ? 'Точки в класирането' : 'League Points', valA: a.points, valB: b.points },
                      { label: isBg ? 'Изиграни мачове' : 'Matches Played', valA: a.played, valB: b.played },
                      { label: isBg ? 'Победи' : 'Wins', valA: a.wins, valB: b.wins },
                      { label: isBg ? 'Вкарани голове (Общо)' : 'Goals Scored (Total)', valA: a.goalsFor, valB: b.goalsFor },
                      { label: isBg ? 'Вкарани голове (Средно на мач)' : 'Goals Scored per Match', valA: a.avgGoalsFor, valB: b.avgGoalsFor },
                      { label: isBg ? 'Пропуснати голове (Общо)' : 'Goals Conceded (Total)', valA: a.goalsAgainst, valB: b.goalsAgainst, lowerIsBetter: true },
                      { label: isBg ? 'Пропуснати голове (Средно на мач)' : 'Goals Conceded per Match', valA: a.avgGoalsAgainst, valB: b.avgGoalsAgainst, lowerIsBetter: true },
                      { label: isBg ? 'Очаквани голове xG (Средно на мач)' : 'Expected Goals xG (Per Match)', valA: a.avgXgFor, valB: b.avgXgFor },
                      { label: isBg ? 'Допуснати очаквани голове xGA (Ср./мач)' : 'Expected Goals Against xGA (Per Match)', valA: a.avgXgAgainst, valB: b.avgXgAgainst, lowerIsBetter: true },
                      { label: isBg ? 'Притежание на топката (%)' : 'Ball Possession (%)', valA: a.avgPossessionPct, valB: b.avgPossessionPct, suffix: '%' },
                      { label: isBg ? 'Общо удари средно на мач' : 'Total Shots per Match', valA: a.avgShotsTotal, valB: b.avgShotsTotal },
                      { label: isBg ? 'Точни удари средно на мач' : 'Shots on Target per Match', valA: a.avgShotsOnTarget, valB: b.avgShotsOnTarget },
                      { label: isBg ? 'Неточни удари средно на мач' : 'Shots off Target per Match', valA: a.avgShotsOffTarget, valB: b.avgShotsOffTarget },
                      { label: isBg ? 'Блокирани удари средно на мач' : 'Blocked Shots per Match', valA: a.avgShotsBlocked, valB: b.avgShotsBlocked },
                      { label: isBg ? 'Удари от наказателното поле (ср./мач)' : 'Shots Inside Box per Match', valA: a.avgShotsInsideBox, valB: b.avgShotsInsideBox },
                      { label: isBg ? 'Точност на ударите (%)' : 'Shot Accuracy (%)', valA: a.shotAccuracyPct, valB: b.shotAccuracyPct, suffix: '%' },
                      { label: isBg ? 'Корнери средно на мач' : 'Corner Kicks per Match', valA: a.avgCornersFor, valB: b.avgCornersFor },
                      { label: isBg ? 'Общо пасове средно на мач' : 'Total Passes per Match', valA: a.avgPassesTotal, valB: b.avgPassesTotal },
                      { label: isBg ? 'Точни пасове средно на мач' : 'Accurate Passes per Match', valA: a.avgPassesAccurate, valB: b.avgPassesAccurate },
                      { label: isBg ? 'Точност на пасовете (%)' : 'Pass Accuracy (%)', valA: a.avgPassesAccuracyPct, valB: b.avgPassesAccuracyPct, suffix: '%' },
                      { label: isBg ? 'Вратарски спасявания средно на мач' : 'Goalkeeper Saves per Match', valA: a.avgGoalkeeperSaves, valB: b.avgGoalkeeperSaves },
                      { label: isBg ? 'Сухи мрежи (Clean Sheets)' : 'Clean Sheets', valA: a.cleanSheets, valB: b.cleanSheets },
                      { label: isBg ? 'Извършени фалове средно на мач' : 'Fouls Committed per Match', valA: a.avgFoulsCommitted, valB: b.avgFoulsCommitted },
                      { label: isBg ? 'Засади средно на мач' : 'Offsides per Match', valA: a.avgOffsides, valB: b.avgOffsides },
                      { label: isBg ? 'Жълти картони (Общо)' : 'Yellow Cards (Total)', valA: a.yellowCardsTotal, valB: b.yellowCardsTotal },
                      { label: isBg ? 'Червени картони (Общо)' : 'Red Cards (Total)', valA: a.redCardsTotal, valB: b.redCardsTotal },
                      { label: isBg ? 'Вкарани дузпи' : 'Penalties Scored', valA: a.penaltiesScored, valB: b.penaltiesScored },
                    ].filter((m) => isPositiveStat(m.valA) && isPositiveStat(m.valB));

                    return (
                      <div className="space-y-2.5">
                        {metrics.map((m, idx) => {
                          const numA = Number(m.valA || 0);
                          const numB = Number(m.valB || 0);
                          const sum = numA + numB || 1;
                          const pctA = Math.round((numA / sum) * 100);
                          const pctB = 100 - pctA;
                          const aWins = m.lowerIsBetter ? numA < numB : numA > numB;
                          const bWins = m.lowerIsBetter ? numB < numA : numB > numA;

                          return (
                            <div
                              key={idx}
                              className="p-3 rounded-xl bg-[#080e16] border border-[#152232] space-y-1.5"
                            >
                              <div className="flex items-center justify-between text-xs font-mono">
                                <span
                                  className={`font-black ${
                                    aWins ? 'text-[#43f08a] text-sm' : 'text-neutral-300'
                                  }`}
                                >
                                  {numA}
                                  {m.suffix || ''}
                                </span>
                                <span className="font-sans font-bold text-white text-center">
                                  {m.label}
                                </span>
                                <span
                                  className={`font-black ${
                                    bWins ? 'text-cyan-300 text-sm' : 'text-neutral-300'
                                  }`}
                                >
                                  {numB}
                                  {m.suffix || ''}
                                </span>
                              </div>
                              <div className="h-2 rounded-full bg-[#111c2a] overflow-hidden flex">
                                <div
                                  className="h-full bg-[#43f08a] transition-all"
                                  style={{ width: `${pctA}%` }}
                                />
                                <div
                                  className="h-full bg-cyan-400 transition-all"
                                  style={{ width: `${pctB}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          )}

          {/* MODE 2: PLAYER VS PLAYER COMPARISON */}
          {compareMode === 'players' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 p-4 rounded-xl bg-[#080e16] border border-[#162232]">
                <div>
                  <label className="text-[11px] font-mono text-[#43f08a] uppercase font-bold block mb-1.5">
                    1. {language === 'bg' ? `Играч 1 (от ${teamName}):` : `Player 1 (from ${teamName}):`}
                  </label>
                  <select
                    value={comparePlayerAId}
                    onChange={(e) => setComparePlayerAId(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-[#0b131e] border border-[#1e3045] text-xs font-bold text-white focus:outline-none focus:border-[#43f08a]"
                  >
                    {squad.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({positionLabel(p.position)})
                        {p.stats?.goals ? ` · ⚽ ${p.stats.goals}` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-mono text-cyan-300 uppercase font-bold block mb-1.5">
                    2. {language === 'bg' ? `Играч 2 (от ${teamName}):` : `Player 2 (from ${teamName}):`}
                  </label>
                  <select
                    value={extPlayerBStats ? '' : comparePlayerBId}
                    onChange={(e) => {
                      setExtPlayerBStats(null);
                      setComparePlayerBId(Number(e.target.value));
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[#0b131e] border border-[#1e3045] text-xs font-bold text-white focus:outline-none focus:border-cyan-400"
                  >
                    {squad.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({positionLabel(p.position)})
                        {p.stats?.goals ? ` · ⚽ ${p.stats.goals}` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="relative">
                  <label className="text-[11px] font-mono text-amber-300 uppercase font-bold block mb-1.5">
                    3. {language === 'bg' ? 'Или потърси Играч 2 от всеки друг отбор:' : 'Or search Player 2 from any club:'}
                  </label>
                  <input
                    type="text"
                    value={extPlayerQuery}
                    onChange={(e) => setExtPlayerQuery(e.target.value)}
                    placeholder={
                      language === 'bg'
                        ? '🔍 Напиши име (напр. Salah, Haaland, Mbappe)...'
                        : '🔍 Search player (e.g. Salah, Haaland, Mbappe)...'
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#0b131e] border border-[#1e3045] text-xs text-white placeholder-[#8f9cae] focus:outline-none focus:border-amber-400"
                  />
                  {extPlayerSearching && (
                    <div className="text-[11px] text-amber-300 font-mono mt-1">
                      {language === 'bg' ? 'Търсене на играч...' : 'Searching player...'}
                    </div>
                  )}
                  {extPlayerResults.length > 0 && (
                    <div className="absolute left-0 right-0 top-full mt-1 z-30 rounded-xl bg-[#08111c] border border-amber-400/50 shadow-2xl max-h-56 overflow-y-auto divide-y divide-[#142234]">
                      {extPlayerResults.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => loadExternalComparisonPlayerB(p.id, p.name)}
                          className="w-full px-3 py-2 text-left hover:bg-[#102033] flex items-center justify-between gap-2 text-xs cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <img src={p.photo} alt={p.name} className="w-6 h-6 rounded-full object-cover" />
                            <span className="font-bold text-white">{p.fullName || p.name}</span>
                          </div>
                          {p.position && <span className="text-[10px] text-[#8f9cae]">{p.position}</span>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {extPlayerBLoading && (
                <div className="p-6 text-center text-xs font-mono text-amber-300">
                  {language === 'bg' ? 'Зареждане на статистика за избрания играч...' : 'Loading player statistics...'}
                </div>
              )}

              {(() => {
                const pAObj = squad.find((p) => p.id === comparePlayerAId) || squad[0];
                const pBObj = squad.find((p) => p.id === comparePlayerBId) || squad[1] || squad[0];
                const stA = pAObj?.stats;
                const stB = extPlayerBStats || pBObj?.stats;
                if (!pAObj || (!pBObj && !extPlayerBStats)) return null;

                const isBg = language === 'bg';
                const pBName = extPlayerBStats ? extPlayerBStats.name : pBObj.name;
                const pBPhoto = extPlayerBStats ? extPlayerBStats.photo : pBObj.photo;
                const pBPos = extPlayerBStats ? extPlayerBStats.position : pBObj.position;
                const pBClubLabel = extPlayerBStats ? extPlayerBClub : teamName;

                const playerMetrics: Array<{
                  label: string;
                  valA: number | null | undefined;
                  valB: number | null | undefined;
                  suffix?: string;
                }> = [
                  { label: isBg ? 'Среден Рейтинг' : 'Average Rating', valA: stA?.rating, valB: stB?.rating },
                  { label: isBg ? 'Изиграни мачове' : 'Appearances', valA: stA?.appearances, valB: stB?.appearances },
                  { label: isBg ? 'Мачове като титуляр' : 'Lineups (Starts)', valA: stA?.lineups, valB: stB?.lineups },
                  { label: isBg ? 'Изиграни минути' : 'Minutes Played', valA: stA?.minutes, valB: stB?.minutes, suffix: "'" },
                  { label: isBg ? 'Отбелязани голове' : 'Goals Scored', valA: stA?.goals, valB: stB?.goals },
                  { label: isBg ? 'Голови асистенции' : 'Goal Assists', valA: stA?.assists, valB: stB?.assists },
                  { label: isBg ? 'Общо удари' : 'Total Shots', valA: stA?.shotsTotal, valB: stB?.shotsTotal },
                  { label: isBg ? 'Точни удари в очертанията' : 'Shots on Target', valA: stA?.shotsOn, valB: stB?.shotsOn },
                  { label: isBg ? 'Неточни удари извън вратата' : 'Shots off Target', valA: stA?.shotsOff, valB: stB?.shotsOff },
                  { label: isBg ? 'Ключови пасове (Голови шансове)' : 'Key Passes', valA: stA?.passesKey, valB: stB?.passesKey },
                  { label: isBg ? 'Общо пасове' : 'Total Passes', valA: stA?.passesTotal, valB: stB?.passesTotal },
                  { label: isBg ? 'Точност на пасовете (%)' : 'Pass Accuracy (%)', valA: stA?.passesAccuracy, valB: stB?.passesAccuracy, suffix: '%' },
                  { label: isBg ? 'Успешни дрибъли' : 'Successful Dribbles', valA: stA?.dribblesSuccess, valB: stB?.dribblesSuccess },
                  { label: isBg ? 'Опити за дрибъл' : 'Dribble Attempts', valA: stA?.dribblesAttempts, valB: stB?.dribblesAttempts },
                  { label: isBg ? 'Шпагати / Отнети топки' : 'Tackles', valA: stA?.tacklesTotal, valB: stB?.tacklesTotal },
                  { label: isBg ? 'Пресечени пасове' : 'Interceptions', valA: stA?.interceptions, valB: stB?.interceptions },
                  { label: isBg ? 'Блокирани удари' : 'Blocks', valA: stA?.blocks, valB: stB?.blocks },
                  { label: isBg ? 'Спечелени единоборства' : 'Duels Won', valA: stA?.duelsWon, valB: stB?.duelsWon },
                  { label: isBg ? 'Спечелени фалове' : 'Fouls Drawn', valA: stA?.foulsDrawn, valB: stB?.foulsDrawn },
                  { label: isBg ? 'Извършени фалове' : 'Fouls Committed', valA: stA?.foulsCommitted, valB: stB?.foulsCommitted },
                  { label: isBg ? 'Вратарски спасявания' : 'Goalkeeper Saves', valA: stA?.saves, valB: stB?.saves },
                  { label: isBg ? 'Вкарани дузпи' : 'Penalties Scored', valA: stA?.penaltiesScored, valB: stB?.penaltiesScored },
                  { label: isBg ? 'Жълти картони' : 'Yellow Cards', valA: stA?.yellowCards, valB: stB?.yellowCards },
                  { label: isBg ? 'Червени картони' : 'Red Cards', valA: stA?.redCards, valB: stB?.redCards },
                ].filter((m) => isPositiveStat(m.valA) || isPositiveStat(m.valB));

                return (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-gradient-to-r from-[#091c16] via-[#0a1420] to-[#0a1a28] border border-[#1d3147]">
                      <div className="flex items-center gap-3">
                        <img
                          src={pAObj.photo}
                          alt={pAObj.name}
                          className="w-12 h-12 rounded-full object-cover border border-[#43f08a]"
                        />
                        <div>
                          <div className="text-sm sm:text-base font-black text-[#43f08a]">
                            {pAObj.name}
                          </div>
                          <div className="text-[11px] text-[#8f9cae]">
                            {teamName} · {positionLabel(pAObj.position)}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-3 text-right">
                        <div>
                          <div className="text-sm sm:text-base font-black text-cyan-300">
                            {pBName}
                          </div>
                          <div className="text-[11px] text-[#8f9cae]">
                            {pBClubLabel} · {positionLabel(pBPos)}
                          </div>
                        </div>
                        <img
                          src={pBPhoto}
                          alt={pBName}
                          className="w-12 h-12 rounded-full object-cover border border-cyan-400"
                        />
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {playerMetrics.map((m, idx) => {
                        const hasA = isPositiveStat(m.valA);
                        const hasB = isPositiveStat(m.valB);
                        const numA = hasA ? Number(m.valA) : 0;
                        const numB = hasB ? Number(m.valB) : 0;
                        const sum = numA + numB || 1;
                        const pctA = Math.round((numA / sum) * 100);
                        const pctB = 100 - pctA;

                        return (
                          <div
                            key={idx}
                            className="p-3 rounded-xl bg-[#080e16] border border-[#152232] space-y-1.5"
                          >
                            <div className="flex items-center justify-between text-xs font-mono">
                              <span
                                className={`font-black ${
                                  numA > numB ? 'text-[#43f08a] text-sm' : 'text-neutral-300'
                                }`}
                              >
                                {hasA ? `${numA}${m.suffix || ''}` : ''}
                              </span>
                              <span className="font-sans font-bold text-white text-center">
                                {m.label}
                              </span>
                              <span
                                className={`font-black ${
                                  numB > numA ? 'text-cyan-300 text-sm' : 'text-neutral-300'
                                }`}
                              >
                                {hasB ? `${numB}${m.suffix || ''}` : ''}
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-[#111c2a] overflow-hidden flex">
                              <div
                                className="h-full bg-[#43f08a] transition-all"
                                style={{ width: `${pctA}%` }}
                              />
                              <div
                                className="h-full bg-cyan-400 transition-all"
                                style={{ width: `${pctB}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2: FULL LEAGUE STANDINGS WITH ALL / HOME / AWAY FILTER */}
      {/* =================================================================== */}
      {!loading && subTab === 'standings' && hasStandings && (
        <div className="rounded-2xl border border-[#182434] bg-[#0b111a] p-5 space-y-4 shadow-xl">
          <div className="flex items-center justify-between border-b border-[#162232] pb-3 flex-wrap gap-3">
            <div className="flex items-center gap-2.5">
              {intel?.league?.name && (
                <LeagueBadge
                  name={intel.league.name}
                  logoUrl={intel.league.logo || undefined}
                  size="md"
                />
              )}
              <div>
                <h3 className="text-base font-extrabold text-white">
                  {intel?.league?.name} — {tt.fullStandingsTitle}
                </h3>
                <p className="text-xs text-[#8f9cae]">
                  {tt.clickAnyTeamSub}
                </p>
              </div>
            </div>

            {/* All / Home / Away Switcher */}
            <div className="flex items-center gap-1.5 bg-[#080e16] p-1 rounded-xl border border-[#162232]">
              {[
                { key: 'all' as const, label: tt.filterOverall },
                { key: 'home' as const, label: tt.filterHome },
                { key: 'away' as const, label: tt.filterAway },
              ].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setStandingsMode(m.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    standingsMode === m.key
                      ? 'bg-[#22c55e] text-[#04130b]'
                      : 'text-[#8f9cae] hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {renderStandingsTable(false)}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 3: FULL SQUAD & PLAYERS WITH COMPLETE NON-ZERO API STATISTICS   */}
      {/* =================================================================== */}
      {!loading && subTab === 'squad' && hasSquad && (
        <div className="rounded-2xl border border-[#182434] bg-[#0b111a] p-5 space-y-5 shadow-xl">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#162232] pb-4">
            <div>
              <h3 className="text-base font-extrabold text-white">
                👕 {teamName} — {tt.officialClubSquad} ({squad.length})
              </h3>
              {coach?.name && (
                <p className="text-xs text-[#8f9cae] mt-0.5">
                  {tt.headCoachLabel}{' '}
                  <strong className="text-white">{coach.name}</strong>
                  {coach.nationality ? ` (${coach.nationality})` : ''}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* View Mode Switcher: Structured Cards vs Compact Table */}
              <div className="flex items-center bg-[#080e16] p-1 rounded-xl border border-[#162232]">
                <button
                  type="button"
                  onClick={() => setSquadViewMode('cards')}
                  className={`px-3 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${
                    squadViewMode === 'cards'
                      ? 'bg-[#22c55e] text-[#04130b]'
                      : 'text-[#8f9cae] hover:text-white'
                  }`}
                >
                  🪪 {language === 'bg' ? 'Структурирани Карти' : 'Structured Cards'}
                </button>
                <button
                  type="button"
                  onClick={() => setSquadViewMode('table')}
                  className={`px-3 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${
                    squadViewMode === 'table'
                      ? 'bg-[#22c55e] text-[#04130b]'
                      : 'text-[#8f9cae] hover:text-white'
                  }`}
                >
                  📊 {language === 'bg' ? 'Компактна Таблица' : 'Compact Table'}
                </button>
              </div>

              <input
                type="text"
                value={playerSearch}
                onChange={(e) => setPlayerSearch(e.target.value)}
                placeholder={tt.searchPlayerPlaceholder}
                className="px-3 py-1.5 rounded-xl bg-[#080e16] border border-[#1a293a] text-xs text-white placeholder-[#8f9cae] focus:outline-none focus:border-[#43f08a]"
              />

              {[
                { key: 'ALL', label: tt.filterAll },
                { key: 'Goalkeeper', label: tt.filterGK },
                { key: 'Defender', label: tt.filterDEF },
                { key: 'Midfielder', label: tt.filterMID },
                { key: 'Attacker', label: tt.filterATT },
              ].map((pf) => (
                <button
                  key={pf.key}
                  type="button"
                  onClick={() => setPosFilter(pf.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    posFilter === pf.key
                      ? 'bg-[#22c55e] text-[#04130b]'
                      : 'bg-[#080e16] border border-[#162232] text-[#8f9cae] hover:text-white'
                  }`}
                >
                  {pf.label}
                </button>
              ))}
            </div>
          </div>

          {/* 1. Top 6 Team Leaders Strip for 1-second visual discovery */}
          {renderSquadTopLeadersStrip()}

          {/* 2. Sort Players by Real API Metrics */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#162232]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-mono text-[#8f9cae] mr-1">
                {language === 'bg' ? 'Подреди играчите по:' : 'Sort players by:'}
              </span>
              {[
                { key: 'default' as const, label: language === 'bg' ? 'По позиция' : 'By Position' },
                { key: 'goals' as const, label: language === 'bg' ? '⚽ Голове' : '⚽ Goals' },
                { key: 'assists' as const, label: language === 'bg' ? '🎯 Асистенции' : '🎯 Assists' },
                { key: 'shots' as const, label: language === 'bg' ? '🥅 Удари' : '🥅 Shots' },
                { key: 'passesKey' as const, label: language === 'bg' ? '🔑 Пасове' : '🔑 Passes' },
                { key: 'defense' as const, label: language === 'bg' ? '🛡️ Защита & Единоб.' : '🛡️ Defense & Duels' },
                { key: 'foulsCards' as const, label: language === 'bg' ? '🟨 Фалове & Картони' : '🟨 Fouls & Cards' },
                { key: 'rating' as const, label: language === 'bg' ? '⭐ Рейтинг' : '⭐ Rating' },
                { key: 'minutes' as const, label: language === 'bg' ? '⏱️ Минути' : '⏱️ Minutes' },
              ].map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setPlayerSort(s.key)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                    playerSort === s.key
                      ? 'bg-cyan-400 text-[#04131d]'
                      : 'bg-[#080e16] border border-[#162232] text-[#8f9cae] hover:text-white'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setCompareMode('players');
                setSubTab('compare');
              }}
              className="px-3 py-1.5 rounded-xl bg-[#0f291e] border border-[#22c55e]/50 text-xs font-extrabold text-[#43f08a] cursor-pointer"
            >
              ⚔️ {language === 'bg' ? 'Сравни двама играчи' : 'Compare Two Players'}
            </button>
          </div>

          {/* VIEW MODE A: COMPACT SMART TABLE (ALL PLAYERS ON ONE SCREEN) */}
          {squadViewMode === 'table' ? (
            <div className="overflow-x-auto rounded-xl border border-[#162232] bg-[#080e16]">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#162232] bg-[#0c1522] text-[10px] font-mono text-[#8f9cae] uppercase">
                    <th className="py-2.5 px-3">{language === 'bg' ? 'Играч' : 'Player'}</th>
                    <th className="py-2.5 px-2 text-center">{language === 'bg' ? 'Поз.' : 'Pos'}</th>
                    <th
                      onClick={() => setPlayerSort('minutes')}
                      className="py-2.5 px-2 text-center cursor-pointer hover:text-white"
                    >
                      {language === 'bg' ? 'Мачове (Мин)' : 'Apps (Min)'}
                    </th>
                    <th
                      onClick={() => setPlayerSort('goals')}
                      className="py-2.5 px-2 text-center cursor-pointer hover:text-[#43f08a]"
                    >
                      ⚽ {language === 'bg' ? 'Голове' : 'Goals'}
                    </th>
                    <th
                      onClick={() => setPlayerSort('assists')}
                      className="py-2.5 px-2 text-center cursor-pointer hover:text-cyan-300"
                    >
                      🎯 {language === 'bg' ? 'Асист.' : 'Assists'}
                    </th>
                    <th
                      onClick={() => setPlayerSort('shots')}
                      className="py-2.5 px-2 text-center cursor-pointer hover:text-white"
                    >
                      🥅 {language === 'bg' ? 'Удари (Точни/Неточни)' : 'Shots (On/Off)'}
                    </th>
                    <th
                      onClick={() => setPlayerSort('passesKey')}
                      className="py-2.5 px-2 text-center cursor-pointer hover:text-amber-300"
                    >
                      🔑 {language === 'bg' ? 'Ключ. Пасове (Общо)' : 'Key Passes (Total)'}
                    </th>
                    <th
                      onClick={() => setPlayerSort('defense')}
                      className="py-2.5 px-2 text-center cursor-pointer hover:text-sky-300"
                    >
                      🛡️ {language === 'bg' ? 'Отнети / Пресечени / Единоб.' : 'Tackles / Int / Duels'}
                    </th>
                    <th
                      onClick={() => setPlayerSort('foulsCards')}
                      className="py-2.5 px-2 text-center cursor-pointer hover:text-orange-300"
                    >
                      ⚠️ {language === 'bg' ? 'Фалове & Картони' : 'Fouls & Cards'}
                    </th>
                    <th
                      onClick={() => setPlayerSort('rating')}
                      className="py-2.5 px-2 text-center cursor-pointer hover:text-[#43f08a]"
                    >
                      ⭐ {language === 'bg' ? 'Рейтинг' : 'Rating'}
                    </th>
                    <th className="py-2.5 px-2 text-right">{language === 'bg' ? 'Сравни' : 'Compare'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#131e2c]">
                  {filteredSquad.map((player) => {
                    const st = player.stats;
                    const isBg = language === 'bg';
                    return (
                      <tr
                        key={player.id || player.name}
                        onClick={(e) =>
                          openPlayerProfile(
                            {
                              playerId: player.id || undefined,
                              playerName: player.name,
                              playerPhoto: player.photo || undefined,
                              teamId: teamId || undefined,
                              teamName,
                              teamLogo: teamLogo || undefined,
                              leagueId: intel?.league?.id || undefined,
                              leagueName: intel?.league?.name || undefined,
                              position: player.position,
                              number: player.number,
                            },
                            e
                          )
                        }
                        className="hover:bg-[#0d1724] transition-colors cursor-pointer"
                      >
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2.5">
                            <img
                              src={player.photo}
                              alt={player.name}
                              loading="lazy"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                              className="w-8 h-8 rounded-full object-cover bg-[#111c2a] border border-[#22354a] shrink-0"
                            />
                            <div>
                              <div className="font-extrabold text-white flex items-center gap-1.5">
                                <span>{player.name}</span>
                                {isPositiveStat(player.number) && (
                                  <span className="text-[10px] font-mono text-[#43f08a]">
                                    #{player.number}
                                  </span>
                                )}
                              </div>
                              {isPositiveStat(player.age) && (
                                <div className="text-[10px] text-[#8f9cae] font-mono">
                                  {player.age} {tt.yearsOld}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-center text-[11px] text-neutral-300 font-semibold">
                          {positionLabel(player.position)}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono">
                          {isPositiveStat(st?.appearances) ? (
                            <div>
                              <span className="font-bold text-white">{st!.appearances}</span>
                              {isPositiveStat(st?.lineups) && (
                                <span className="text-[#8f9cae]"> ({st!.lineups})</span>
                              )}
                              {isPositiveStat(st?.minutes) && (
                                <div className="text-[10px] text-cyan-300">{st!.minutes}'</div>
                              )}
                            </div>
                          ) : (
                            <span className="text-neutral-600">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono">
                          {isPositiveStat(st?.goals) ? (
                            <span className="px-2 py-0.5 rounded bg-[#0f291e] text-[#43f08a] font-black">
                              {st!.goals}
                            </span>
                          ) : (
                            <span className="text-neutral-600">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono">
                          {isPositiveStat(st?.assists) ? (
                            <span className="px-2 py-0.5 rounded bg-[#0b2031] text-cyan-300 font-black">
                              {st!.assists}
                            </span>
                          ) : (
                            <span className="text-neutral-600">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono">
                          {isPositiveStat(st?.shotsTotal) ? (
                            <div>
                              <span className="font-bold text-white">{st!.shotsTotal}</span>
                              <span className="text-[10px] text-[#8f9cae] ml-1">
                                ({isPositiveStat(st?.shotsOn) ? <span className="text-[#43f08a]">{st!.shotsOn}✓</span> : ''}
                                {isPositiveStat(st?.shotsOn) && isPositiveStat(st?.shotsOff) ? '/' : ''}
                                {isPositiveStat(st?.shotsOff) ? <span className="text-amber-300">{st!.shotsOff}✗</span> : ''})
                              </span>
                            </div>
                          ) : (
                            <span className="text-neutral-600">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono">
                          {isPositiveStat(st?.passesKey) || isPositiveStat(st?.passesTotal) ? (
                            <div>
                              {isPositiveStat(st?.passesKey) && (
                                <span className="font-bold text-amber-300 mr-1">{st!.passesKey}🔑</span>
                              )}
                              {isPositiveStat(st?.passesTotal) && (
                                <span className="text-[10px] text-neutral-300">
                                  ({st!.passesTotal}{isPositiveStat(st?.passesAccuracy) ? ` · ${st!.passesAccuracy}%` : ''})
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-neutral-600">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono text-[11px]">
                          {isPositiveStat(st?.tacklesTotal) ||
                          isPositiveStat(st?.interceptions) ||
                          isPositiveStat(st?.duelsWon) ||
                          isPositiveStat(st?.saves) ? (
                            <div className="flex items-center justify-center gap-1.5 flex-wrap">
                              {isPositiveStat(st?.tacklesTotal) && (
                                <span className="text-sky-300" title={isBg ? 'Шпагати' : 'Tackles'}>
                                  {st!.tacklesTotal}Ш
                                </span>
                              )}
                              {isPositiveStat(st?.interceptions) && (
                                <span className="text-cyan-300" title={isBg ? 'Пресечени' : 'Interceptions'}>
                                  {st!.interceptions}П
                                </span>
                              )}
                              {isPositiveStat(st?.duelsWon) && (
                                <span className="text-neutral-300" title={isBg ? 'Единоборства' : 'Duels Won'}>
                                  {st!.duelsWon}Е
                                </span>
                              )}
                              {isPositiveStat(st?.saves) && (
                                <span className="text-[#43f08a]" title={isBg ? 'Спасявания' : 'Saves'}>
                                  🧤{st!.saves}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-neutral-600">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono text-[11px]">
                          {isPositiveStat(st?.foulsCommitted) ||
                          isPositiveStat(st?.yellowCards) ||
                          isPositiveStat(st?.redCards) ? (
                            <div className="flex items-center justify-center gap-1.5">
                              {isPositiveStat(st?.foulsCommitted) && (
                                <span className="text-orange-300">{st!.foulsCommitted}Ф</span>
                              )}
                              {isPositiveStat(st?.yellowCards) && (
                                <span className="text-yellow-300">🟨{st!.yellowCards}</span>
                              )}
                              {isPositiveStat(st?.redCards) && (
                                <span className="text-rose-400">🟥{st!.redCards}</span>
                              )}
                            </div>
                          ) : (
                            <span className="text-neutral-600">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono">
                          {isPositiveStat(st?.rating) ? (
                            <span className="px-2 py-0.5 rounded bg-[#0f291e] text-[#43f08a] font-black">
                              {st!.rating}
                            </span>
                          ) : (
                            <span className="text-neutral-600">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-right" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => {
                              if (player.id) {
                                setComparePlayerAId(player.id);
                                setCompareMode('players');
                                setSubTab('compare');
                              }
                            }}
                            className="px-2 py-1 rounded bg-[#0f291e] hover:bg-[#173d2c] border border-[#22c55e]/40 text-[10px] font-bold text-[#43f08a] cursor-pointer"
                          >
                            ⚔️
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            /* VIEW MODE B: STRUCTURED CATEGORIZED PLAYER CARDS */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredSquad.map((player) => {
                const st = player.stats;
                const isBg = language === 'bg';

                // Group non-zero player stats into 3 clean mini-sections inside each card
                const attackTags: Array<{ label: string; val: string; color: string }> = [];
                const passDribbleTags: Array<{ label: string; val: string; color: string }> = [];
                const defDisciplineTags: Array<{ label: string; val: string; color: string }> = [];

                if (st) {
                  if (isPositiveStat(st.goals)) {
                    attackTags.push({
                      label: isBg ? 'Голове' : 'Goals',
                      val: `⚽ ${st.goals}`,
                      color: 'text-[#43f08a]',
                    });
                  }
                  if (isPositiveStat(st.assists)) {
                    attackTags.push({
                      label: isBg ? 'Асистенции' : 'Assists',
                      val: `🎯 ${st.assists}`,
                      color: 'text-cyan-300',
                    });
                  }
                  if (isPositiveStat(st.shotsTotal)) {
                    attackTags.push({
                      label: isBg ? 'Общо удари' : 'Total Shots',
                      val: `${st.shotsTotal}`,
                      color: 'text-white',
                    });
                  }
                  if (isPositiveStat(st.shotsOn)) {
                    attackTags.push({
                      label: isBg ? 'Точни удари' : 'On Target',
                      val: `${st.shotsOn} (${Math.round((st.shotsOn / Math.max(1, st.shotsTotal)) * 100)}%)`,
                      color: 'text-[#43f08a]',
                    });
                  }
                  if (isPositiveStat(st.shotsOff)) {
                    attackTags.push({
                      label: isBg ? 'Неточни удари' : 'Off Target',
                      val: `${st.shotsOff}`,
                      color: 'text-amber-300',
                    });
                  }
                  if (isPositiveStat(st.penaltiesScored)) {
                    attackTags.push({
                      label: isBg ? 'Дузпи' : 'Penalties',
                      val: `${st.penaltiesScored}`,
                      color: 'text-[#43f08a]',
                    });
                  }

                  if (isPositiveStat(st.passesKey)) {
                    passDribbleTags.push({
                      label: isBg ? 'Ключови пасове' : 'Key Passes',
                      val: `🔑 ${st.passesKey}`,
                      color: 'text-amber-300',
                    });
                  }
                  if (isPositiveStat(st.passesTotal)) {
                    passDribbleTags.push({
                      label: isBg ? 'Общо пасове' : 'Total Passes',
                      val: `${st.passesTotal.toLocaleString()}${isPositiveStat(st.passesAccuracy) ? ` (${st.passesAccuracy}%)` : ''}`,
                      color: 'text-white',
                    });
                  }
                  if (isPositiveStat(st.dribblesSuccess)) {
                    passDribbleTags.push({
                      label: isBg ? 'Успешни дрибъли' : 'Dribbles',
                      val: `${st.dribblesSuccess}${isPositiveStat(st.dribblesAttempts) ? `/${st.dribblesAttempts}` : ''}`,
                      color: 'text-cyan-300',
                    });
                  }
                  if (isPositiveStat(st.foulsDrawn)) {
                    passDribbleTags.push({
                      label: isBg ? 'Спечелени фалове' : 'Fouls Drawn',
                      val: `${st.foulsDrawn}`,
                      color: 'text-neutral-200',
                    });
                  }

                  if (isPositiveStat(st.tacklesTotal)) {
                    defDisciplineTags.push({
                      label: isBg ? 'Шпагати / Отнети' : 'Tackles',
                      val: `${st.tacklesTotal}`,
                      color: 'text-sky-300',
                    });
                  }
                  if (isPositiveStat(st.interceptions)) {
                    defDisciplineTags.push({
                      label: isBg ? 'Пресечени пасове' : 'Interceptions',
                      val: `${st.interceptions}`,
                      color: 'text-cyan-300',
                    });
                  }
                  if (isPositiveStat(st.blocks)) {
                    defDisciplineTags.push({
                      label: isBg ? 'Блокирани удари' : 'Blocks',
                      val: `${st.blocks}`,
                      color: 'text-neutral-200',
                    });
                  }
                  if (isPositiveStat(st.duelsWon)) {
                    defDisciplineTags.push({
                      label: isBg ? 'Единоборства' : 'Duels Won',
                      val: `${st.duelsWon}${isPositiveStat(st.duelsTotal) ? `/${st.duelsTotal}` : ''}`,
                      color: 'text-white',
                    });
                  }
                  if (isPositiveStat(st.saves)) {
                    defDisciplineTags.push({
                      label: isBg ? 'Спасявания' : 'GK Saves',
                      val: `🧤 ${st.saves}`,
                      color: 'text-[#43f08a]',
                    });
                  }
                  if (isPositiveStat(st.foulsCommitted)) {
                    defDisciplineTags.push({
                      label: isBg ? 'Извършени фалове' : 'Fouls',
                      val: `${st.foulsCommitted}`,
                      color: 'text-orange-300',
                    });
                  }
                  if (isPositiveStat(st.yellowCards)) {
                    defDisciplineTags.push({
                      label: isBg ? 'Жълти картони' : 'Yellow Cards',
                      val: `🟨 ${st.yellowCards}`,
                      color: 'text-yellow-300',
                    });
                  }
                  if (isPositiveStat(st.redCards)) {
                    defDisciplineTags.push({
                      label: isBg ? 'Червени картони' : 'Red Cards',
                      val: `🟥 ${st.redCards}`,
                      color: 'text-rose-400',
                    });
                  }
                }

                return (
                  <div
                    key={player.id || player.name}
                    onClick={(e) =>
                      openPlayerProfile(
                        {
                          playerId: player.id || undefined,
                          playerName: player.name,
                          playerPhoto: player.photo || undefined,
                          teamId: teamId || undefined,
                          teamName,
                          teamLogo: teamLogo || undefined,
                          leagueId: intel?.league?.id || undefined,
                          leagueName: intel?.league?.name || undefined,
                          position: player.position,
                          number: player.number,
                        },
                        e
                      )
                    }
                    className="p-4 rounded-xl border border-[#162434] bg-[#080e16] hover:border-[#43f08a]/50 hover:bg-[#0c1521] transition-all cursor-pointer group flex flex-col justify-between space-y-3"
                  >
                    {/* Player Header + Top Quick Strip (Apps, Minutes, Rating) */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={player.photo}
                            alt={player.name}
                            loading="lazy"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                            className="w-12 h-12 rounded-full object-cover bg-[#111c2a] border border-[#22354a] shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-extrabold text-white group-hover:text-[#43f08a] transition-colors truncate">
                              {player.name}
                            </div>
                            <div className="text-xs text-[#8f9cae] flex items-center gap-1.5 mt-0.5 flex-wrap">
                              <span className="text-neutral-300 font-semibold">
                                {positionLabel(player.position)}
                              </span>
                              {isPositiveStat(player.age) && (
                                <>
                                  <span>·</span>
                                  <span className="font-mono">
                                    {player.age} {tt.yearsOld}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <div className="flex items-center gap-1.5">
                            {isPositiveStat(st?.rating) && (
                              <span className="px-2 py-0.5 rounded-md bg-[#0f291e] border border-[#22c55e]/40 font-mono text-xs font-black text-[#43f08a]">
                                ★ {st!.rating}
                              </span>
                            )}
                            {isPositiveStat(player.number) && (
                              <span className="px-2 py-0.5 rounded-md bg-[#111d2c] border border-[#21344a] font-mono text-xs font-black text-white">
                                #{player.number}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (player.id) {
                                setComparePlayerAId(player.id);
                                setCompareMode('players');
                                setSubTab('compare');
                              }
                            }}
                            className="px-2 py-0.5 rounded bg-[#0f291e] hover:bg-[#173d2c] border border-[#22c55e]/40 text-[10px] font-bold text-[#43f08a] cursor-pointer"
                          >
                            ⚔️ {isBg ? 'Сравни' : 'Compare'}
                          </button>
                        </div>
                      </div>

                      {/* Playing Time Bar */}
                      {st && (isPositiveStat(st.appearances) || isPositiveStat(st.minutes)) && (
                        <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#0c1522] border border-[#162638] text-[11px] font-mono">
                          {isPositiveStat(st.appearances) && (
                            <span className="text-neutral-200">
                              🏟️ <strong className="text-white">{st.appearances}</strong> {isBg ? 'мача' : 'apps'}
                              {isPositiveStat(st.lineups) ? ` (${st.lineups} ${isBg ? 'тит.' : 'starts'})` : ''}
                            </span>
                          )}
                          {isPositiveStat(st.minutes) && (
                            <span className="text-cyan-300 font-bold">⏱️ {st.minutes}'</span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Categorized Stat Sections (Only rendered if non-empty) */}
                    {(attackTags.length > 0 || passDribbleTags.length > 0 || defDisciplineTags.length > 0) && (
                      <div className="space-y-2 pt-1 border-t border-[#141f2d] text-[11px]">
                        {attackTags.length > 0 && (
                          <div className="p-2 rounded-lg bg-[#0a1513] border border-[#22c55e]/25 space-y-1">
                            <div className="text-[9px] font-mono font-bold text-[#43f08a] uppercase">
                              ⚽ {isBg ? 'Атака & Удари' : 'Attack & Shots'}
                            </div>
                            <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                              {attackTags.map((t, i) => (
                                <div key={i} className="flex items-center justify-between gap-1">
                                  <span className="text-[#8f9cae] truncate">{t.label}</span>
                                  <span className={`font-mono font-bold ${t.color} shrink-0`}>{t.val}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {passDribbleTags.length > 0 && (
                          <div className="p-2 rounded-lg bg-[#0a131d] border border-cyan-400/25 space-y-1">
                            <div className="text-[9px] font-mono font-bold text-cyan-300 uppercase">
                              🔑 {isBg ? 'Пасове & Креативност' : 'Passing & Playmaking'}
                            </div>
                            <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                              {passDribbleTags.map((t, i) => (
                                <div key={i} className="flex items-center justify-between gap-1">
                                  <span className="text-[#8f9cae] truncate">{t.label}</span>
                                  <span className={`font-mono font-bold ${t.color} shrink-0`}>{t.val}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {defDisciplineTags.length > 0 && (
                          <div className="p-2 rounded-lg bg-[#121210] border border-amber-400/25 space-y-1">
                            <div className="text-[9px] font-mono font-bold text-amber-300 uppercase">
                              🛡️ {isBg ? 'Защита, Фалове & Картони' : 'Defense, Fouls & Cards'}
                            </div>
                            <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                              {defDisciplineTags.map((t, i) => (
                                <div key={i} className="flex items-center justify-between gap-1">
                                  <span className="text-[#8f9cae] truncate">{t.label}</span>
                                  <span className={`font-mono font-bold ${t.color} shrink-0`}>{t.val}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 4: ALL RECENT & UPCOMING MATCHES */}
      {/* =================================================================== */}
      {!loading && subTab === 'matches' && hasMatches && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {recentMatches.length > 0 && (
            <div className="rounded-2xl border border-[#182434] bg-[#0b111a] p-5 space-y-3.5 shadow-xl">
              <h3 className="text-sm font-extrabold text-white border-b border-[#162232] pb-2.5">
                {tt.recentFinishedTitle} ({recentMatches.length})
              </h3>
              <div className="space-y-2">
                {recentMatches.map((m) => (
                  <div
                    key={m.fixtureId}
                    onClick={() => handleFixtureClick(m)}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-[#15202e] bg-[#080e16] hover:border-[#43f08a]/50 transition-colors cursor-pointer text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-5 h-5 rounded text-[10px] font-mono font-black flex items-center justify-center shrink-0 ${
                          m.result === 'W'
                            ? 'bg-[#10b981] text-[#04130b]'
                            : m.result === 'D'
                            ? 'bg-[#475569] text-white'
                            : 'bg-[#ef4444] text-white'
                        }`}
                      >
                        {m.result}
                      </span>
                      <div className="text-[10px] font-mono text-[#8f9cae]">
                        <div>{m.date}</div>
                        <div className="text-[9px]">{m.league}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) =>
                          openTeamProfile(
                            {
                              teamId: m.homeTeamId,
                              teamName: m.homeTeam,
                              teamLogo: m.homeLogo,
                              leagueId: m.leagueId,
                              leagueName: m.league,
                            },
                            e
                          )
                        }
                        className="flex items-center gap-1.5 text-white font-semibold hover:text-[#43f08a] cursor-pointer"
                      >
                        <span>{m.homeTeam}</span>
                        <TeamBadge
                          name={m.homeTeam}
                          logoUrl={m.homeLogo}
                          teamId={m.homeTeamId}
                          size="sm"
                        />
                      </button>

                      <span className="px-2 py-0.5 rounded bg-[#121d2b] font-mono font-black text-white">
                        {m.homeScore} - {m.awayScore}
                      </span>

                      <button
                        type="button"
                        onClick={(e) =>
                          openTeamProfile(
                            {
                              teamId: m.awayTeamId,
                              teamName: m.awayTeam,
                              teamLogo: m.awayLogo,
                              leagueId: m.leagueId,
                              leagueName: m.league,
                            },
                            e
                          )
                        }
                        className="flex items-center gap-1.5 text-white font-semibold hover:text-[#43f08a] cursor-pointer"
                      >
                        <TeamBadge
                          name={m.awayTeam}
                          logoUrl={m.awayLogo}
                          teamId={m.awayTeamId}
                          size="sm"
                        />
                        <span>{m.awayTeam}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {upcomingMatches.length > 0 && (
            <div className="rounded-2xl border border-[#182434] bg-[#0b111a] p-5 space-y-3.5 shadow-xl">
              <h3 className="text-sm font-extrabold text-white border-b border-[#162232] pb-2.5">
                {tt.upcomingFixturesTitle} ({upcomingMatches.length})
              </h3>
              <div className="space-y-2">
                {upcomingMatches.map((m) => (
                  <div
                    key={m.fixtureId}
                    onClick={() => handleFixtureClick(m)}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-[#15202e] bg-[#080e16] hover:border-[#43f08a]/50 transition-colors cursor-pointer text-xs"
                  >
                    <div className="text-[10px] font-mono text-[#8f9cae]">
                      <div className="text-white font-bold">{m.date}</div>
                      <div className="text-[9px] text-[#43f08a]">{m.round || m.league}</div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) =>
                          openTeamProfile(
                            {
                              teamId: m.homeTeamId,
                              teamName: m.homeTeam,
                              teamLogo: m.homeLogo,
                              leagueId: m.leagueId,
                              leagueName: m.league,
                            },
                            e
                          )
                        }
                        className="flex items-center gap-1.5 text-white font-semibold hover:text-[#43f08a] cursor-pointer"
                      >
                        <span>{m.homeTeam}</span>
                        <TeamBadge
                          name={m.homeTeam}
                          logoUrl={m.homeLogo}
                          teamId={m.homeTeamId}
                          size="sm"
                        />
                      </button>

                      <span className="px-2 py-0.5 rounded bg-[#101c2a] font-mono font-bold text-amber-400">
                        {m.time || 'VS'}
                      </span>

                      <button
                        type="button"
                        onClick={(e) =>
                          openTeamProfile(
                            {
                              teamId: m.awayTeamId,
                              teamName: m.awayTeam,
                              teamLogo: m.awayLogo,
                              leagueId: m.leagueId,
                              leagueName: m.league,
                            },
                            e
                          )
                        }
                        className="flex items-center gap-1.5 text-white font-semibold hover:text-[#43f08a] cursor-pointer"
                      >
                        <TeamBadge
                          name={m.awayTeam}
                          logoUrl={m.awayLogo}
                          teamId={m.awayTeamId}
                          size="sm"
                        />
                        <span>{m.awayTeam}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL WINDOW: MATCH DETAILS WHEN CLICKING A FORM DOT OR PAST MATCH */}
      {/* =================================================================== */}
      {selectedFixture && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in"
          onClick={() => setSelectedFixture(null)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl border border-[#1f3347] bg-[#081018] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#162232] bg-[#0b1520]">
              <div className="flex items-center gap-2 text-xs text-neutral-200 font-semibold">
                <LeagueBadge
                  name={fixtureModalIntel?.league || selectedFixture.league}
                  logoUrl={selectedFixture.leagueLogo}
                  size="xs"
                />
                <span>{fixtureModalIntel?.league || selectedFixture.league}</span>
                <span className="text-neutral-500">·</span>
                <span className="font-mono text-[#43f08a]">
                  {fixtureModalIntel?.date || selectedFixture.date}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFixture(null)}
                className="w-7 h-7 rounded-lg border border-[#1e2d40] bg-[#0e1622] hover:border-[#43f08a] text-neutral-300 hover:text-white flex items-center justify-center text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-6 bg-gradient-to-r from-[#07111a] via-[#0b1b20] to-[#08111a] border-b border-[#162232]">
              <div className="grid grid-cols-11 gap-3 items-center">
                <div className="col-span-4 flex items-center gap-3">
                  <TeamBadge
                    name={selectedFixture.homeTeam}
                    logoUrl={fixtureModalIntel?.homeLogo || selectedFixture.homeLogo}
                    teamId={selectedFixture.homeTeamId}
                    size="md"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const nextTarget = {
                        teamId: selectedFixture.homeTeamId,
                        teamName: selectedFixture.homeTeam,
                        teamLogo: selectedFixture.homeLogo,
                      };
                      setSelectedFixture(null);
                      openTeamProfile(nextTarget);
                    }}
                    className="text-sm sm:text-base font-extrabold text-white hover:text-[#43f08a] text-left leading-tight cursor-pointer"
                  >
                    {selectedFixture.homeTeam}
                  </button>
                </div>

                <div className="col-span-3 text-center">
                  <div className="inline-block rounded-xl border border-[#1f3144] bg-[#060b12]/90 px-4 py-2">
                    <div className="text-[10px] font-mono font-bold text-[#43f08a] uppercase">
                      {fixtureModalIntel?.halftimeScore ||
                        (selectedFixture.status === 'FINISHED'
                          ? tt.finalScore
                          : selectedFixture.time)}
                    </div>
                    <div className="text-2xl sm:text-3xl font-black text-white font-mono">
                      {selectedFixture.status === 'SCHEDULED'
                        ? 'VS'
                        : `${fixtureModalIntel?.homeScore ?? selectedFixture.homeScore} - ${
                            fixtureModalIntel?.awayScore ?? selectedFixture.awayScore
                          }`}
                    </div>
                  </div>
                </div>

                <div className="col-span-4 flex items-center justify-end gap-3 text-right">
                  <button
                    type="button"
                    onClick={() => {
                      const nextTarget = {
                        teamId: selectedFixture.awayTeamId,
                        teamName: selectedFixture.awayTeam,
                        teamLogo: selectedFixture.awayLogo,
                      };
                      setSelectedFixture(null);
                      openTeamProfile(nextTarget);
                    }}
                    className="text-sm sm:text-base font-extrabold text-white hover:text-[#43f08a] text-right leading-tight cursor-pointer"
                  >
                    {selectedFixture.awayTeam}
                  </button>
                  <TeamBadge
                    name={selectedFixture.awayTeam}
                    logoUrl={fixtureModalIntel?.awayLogo || selectedFixture.awayLogo}
                    teamId={selectedFixture.awayTeamId}
                    size="md"
                  />
                </div>
              </div>
            </div>

            <div className="p-5 max-h-[55vh] overflow-y-auto space-y-4">
              {fixtureModalLoading ? (
                <div className="py-8 text-center text-xs text-[#8f9cae] font-mono">
                  {tt.loadingTimeline}
                </div>
              ) : (
                <>
                  {fixtureModalIntel?.events && fixtureModalIntel.events.length > 0 ? (
                    <div className="space-y-1.5">
                      {fixtureModalIntel.events.map((ev, idx) => (
                        <div
                          key={idx}
                          className={`flex items-center gap-3 p-2 rounded-xl border text-xs ${
                            ev.highlight
                              ? 'border-[#1e553b] bg-[#0d2119]'
                              : 'border-[#15202e] bg-[#0b121c]'
                          }`}
                        >
                          <span className="w-10 font-mono text-[11px] text-[#43f08a] font-bold">
                            {ev.min}
                          </span>
                          <span className="text-sm">{ev.icon}</span>
                          <div className="flex-1 min-w-0">
                            <div className="font-bold text-white truncate">{ev.title}</div>
                            <div className="text-[11px] text-[#8f9cae] truncate">{ev.sub}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl border border-[#15202e] bg-[#0b121c] text-xs text-[#8f9cae] text-center">
                      {selectedFixture.homeTeam} {selectedFixture.homeScore} -{' '}
                      {selectedFixture.awayScore} {selectedFixture.awayTeam}
                    </div>
                  )}

                  {fixtureModalIntel?.hasRealStats && fixtureModalIntel.stats && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center font-mono text-xs pt-2 border-t border-[#162232]">
                      <div className="p-2.5 rounded-xl bg-[#0b121c] border border-[#15202e]">
                        <span className="text-[10px] text-[#8f9cae] block">
                          {tt.possession}
                        </span>
                        <span className="font-bold text-white">
                          {fixtureModalIntel.stats.possessionHome}% -{' '}
                          {fixtureModalIntel.stats.possessionAway}%
                        </span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[#0b121c] border border-[#15202e]">
                        <span className="text-[10px] text-[#8f9cae] block">
                          {tt.shotsOnTarget}
                        </span>
                        <span className="font-bold text-white">
                          {fixtureModalIntel.stats.shotsHome} (
                          {fixtureModalIntel.stats.shotsOnTargetHome}) -{' '}
                          {fixtureModalIntel.stats.shotsAway} (
                          {fixtureModalIntel.stats.shotsOnTargetAway})
                        </span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[#0b121c] border border-[#15202e]">
                        <span className="text-[10px] text-[#8f9cae] block">
                          {tt.corners}
                        </span>
                        <span className="font-bold text-white">
                          {fixtureModalIntel.stats.cornersHome} -{' '}
                          {fixtureModalIntel.stats.cornersAway}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[#0b121c] border border-[#15202e]">
                        <span className="text-[10px] text-[#8f9cae] block">
                          🟨 {tt.yellowCards}
                        </span>
                        <span className="font-bold text-white">
                          {fixtureModalIntel.stats.yellowCardsHome} -{' '}
                          {fixtureModalIntel.stats.yellowCardsAway}
                        </span>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
