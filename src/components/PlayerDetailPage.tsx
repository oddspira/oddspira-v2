import React, { useState, useEffect } from 'react';
import { Language, SelectedPlayerTarget } from '../types';
import { openTeamProfile, openPlayerProfile } from './TeamBadge';

interface PlayerCompetitionStat {
  leagueId: number | null;
  leagueName: string;
  leagueCountry: string;
  leagueLogo: string;
  season: number | null;
  teamId: number | null;
  teamName: string;
  teamLogo: string;
  position: string;
  number: number | null;
  captain: boolean;
  appearances: number;
  lineups: number;
  minutes: number;
  rating: string | number | null;
  subIn: number;
  subOut: number;
  bench: number;
  goals: number;
  conceded: number;
  assists: number;
  saves: number;
  shotsTotal: number;
  shotsOn: number;
  passesTotal: number;
  passesKey: number;
  passesAccuracy: number | null;
  tacklesTotal: number;
  tacklesBlocks?: number;
  blocks?: number;
  tacklesInterceptions?: number;
  interceptions?: number;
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

interface PlayerTransferItem {
  date: string;
  type: string;
  teamIn: { id: number | null; name: string; logo: string };
  teamOut: { id: number | null; name: string; logo: string };
}

interface PlayerTrophyItem {
  league: string;
  country: string;
  season: string;
  place: string;
}

interface PlayerSidelinedItem {
  type: string;
  start: string;
  end: string;
}

interface PlayerTotalsSummary {
  appearances: number;
  lineups: number;
  minutes: number;
  subIn?: number;
  subOut?: number;
  bench?: number;
  goals: number;
  assists: number;
  saves: number;
  conceded: number;
  shotsTotal: number;
  shotsOn: number;
  passesTotal: number;
  passesKey: number;
  passesAccuracy?: number | null;
  tacklesTotal: number;
  blocks?: number;
  interceptions: number;
  duelsTotal: number;
  duelsWon: number;
  dribblesAttempts: number;
  dribblesSuccess: number;
  foulsDrawn: number;
  foulsCommitted: number;
  yellowCards: number;
  yellowRedCards?: number;
  redCards: number;
  penaltiesWon?: number;
  penaltiesCommitted?: number;
  penaltiesScored: number;
  penaltiesMissed: number;
  penaltiesSaved?: number;
  avgRating: string | number | null;
}

interface PlayerIntelResponse {
  season: number;
  player: {
    id: number;
    name: string;
    firstname: string;
    lastname: string;
    age: number | null;
    birthDate: string;
    birthPlace: string;
    birthCountry: string;
    nationality: string;
    height: string;
    weight: string;
    injured: boolean;
    photo: string;
    position: string;
    number: number | null;
    currentTeam?: {
      id: number | null;
      name: string;
      logo: string;
    };
  };
  primaryTeam?: {
    id: number | null;
    name: string;
    logo: string;
  } | null;
  totals?: PlayerTotalsSummary;
  summary?: PlayerTotalsSummary;
  statistics?: PlayerCompetitionStat[];
  competitions?: PlayerCompetitionStat[];
  transfers: PlayerTransferItem[];
  trophies: PlayerTrophyItem[];
  sidelined: PlayerSidelinedItem[];
}

interface PlayerSearchHit {
  id: number;
  name: string;
  firstname: string;
  lastname: string;
  age: number | null;
  nationality: string;
  position: string;
  number: number | null;
  photo: string;
  height: string;
  weight: string;
}

interface PlayerDetailPageProps {
  language?: Language;
  target: SelectedPlayerTarget;
  onBack: () => void;
  onOpenLeague?: (leagueId: number, leagueName: string, country?: string) => void;
}

type SubTab = 'stats' | 'transfers' | 'trophies' | 'sidelined';

interface PlayerI18nEntry {
  home: string;
  back: string;
  searchPlaceholder: string;
  searchingGlobal: string;
  noPlayersFound: string;
  injuredBadge: string;
  nationality: string;
  age: string;
  yearsSuffix: string;
  birthPlace: string;
  height: string;
  weight: string;
  wonTrophies: string;
  matchesStarter: string;
  goalsAssists: string;
  shotsOnTarget: string;
  keyPasses: string;
  penScored: string;
  dribblesSub: string;
  duelsSub: string;
  tabStats: string;
  tabTransfers: string;
  tabTrophies: string;
  tabSidelined: string;
  seasonLabel: string;
  currentSeason: string;
  loadingDossier: string;
  errorSearchHint: string;
  seasonStatsTitle: string;
  seasonStatsSub: string;
  noStatsForSeason: string;
  thTournament: string;
  thClub: string;
  thMatches: string;
  thMinutes: string;
  thGoals: string;
  thAssists: string;
  thShots: string;
  thKeyPasses: string;
  thDribbles: string;
  thDuels: string;
  thCards: string;
  thRating: string;
  cardAttackTitle: string;
  rowGoalsScored: string;
  rowGoalAssists: string;
  rowShotsTotalOn: string;
  rowShotAccuracy: string;
  rowPenaltiesScoredMissed: string;
  cardPlaymakingTitle: string;
  rowTotalPasses: string;
  rowKeyPassesChances: string;
  rowDribblesSuccessAtt: string;
  rowDribbleSuccessRate: string;
  rowFoulsDrawn: string;
  cardDefenseTitle: string;
  rowTacklesTotal: string;
  rowInterceptions: string;
  rowDuelsWon: string;
  rowFoulsCommitted: string;
  rowYellowRedCards: string;
  transfersTitle: string;
  transfersSub: string;
  noTransfers: string;
  fromClub: string;
  toClub: string;
  transferDefault: string;
  trophiesTitle: string;
  trophiesSub: string;
  noTrophies: string;
  championBadge: string;
  sidelinedTitle: string;
  sidelinedSub: string;
  noSidelined: string;
  officialAbsence: string;
  fromDate: string;
  toDate: string;
  activeInjury: string;
  posGK: string;
  posDF: string;
  posMF: string;
  posFW: string;
}

const PLAYER_DICT: Record<Language, PlayerI18nEntry> = {
  bg: {
    home: 'Начало',
    back: '← Назад',
    searchPlaceholder: '🔍 Потърси всеки футболист по име...',
    searchingGlobal: 'Търсене в глобалната база от футболисти...',
    noPlayersFound: 'Няма намерени футболисти за',
    injuredBadge: '🏥 Контузен / Извън групата',
    nationality: 'Националност',
    age: 'Възраст',
    yearsSuffix: 'г.',
    birthPlace: 'Място на раждане',
    height: 'Ръст',
    weight: 'Тегло',
    wonTrophies: 'спечелени трофея',
    matchesStarter: 'МАЧОВЕ (ТИТУЛЯР)',
    goalsAssists: 'ГОЛОВЕ / АСИСТЕНЦИИ',
    shotsOnTarget: 'УДАРИ (ТОЧНИ)',
    keyPasses: 'КЛЮЧОВИ ПАСОВЕ',
    penScored: 'Дузпи',
    dribblesSub: 'Дрибъли',
    duelsSub: 'Единоборства',
    tabStats: 'Статистика по турнири',
    tabTransfers: 'Трансферна история',
    tabTrophies: 'Трофеи и отличия',
    tabSidelined: 'Контузии и отсъствия',
    seasonLabel: 'Сезон:',
    currentSeason: 'Актуален',
    loadingDossier: 'Зареждане на пълно досие, сезонна статистика, трансфери и трофеи за',
    errorSearchHint: 'Можете да използвате търсачката горе вдясно, за да потърсите футболиста по име на латиница.',
    seasonStatsTitle: 'Сезонна статистика по първенства и турнири',
    seasonStatsSub: 'Кликни върху турнир или отбор, за да отвориш техния официален профил',
    noStatsForSeason: 'Няма записана статистика за избрания сезон. Избери друг сезон от бутоните горе вдясно (напр. 2024/25 или 2023/24).',
    thTournament: 'ТУРНИР',
    thClub: 'КЛУБ',
    thMatches: 'МАЧОВЕ (ТИТ.)',
    thMinutes: 'МИНУТИ',
    thGoals: 'ГОЛОВЕ',
    thAssists: 'АСИСТ.',
    thShots: 'УДАРИ (ТОЧНИ)',
    thKeyPasses: 'КЛЮЧ. ПАСОВЕ',
    thDribbles: 'ДРИБЪЛИ',
    thDuels: 'ЕДИНОБОРСТВА',
    thCards: 'КАРТОНИ',
    thRating: 'РЕЙТИНГ',
    cardAttackTitle: '⚽ Атака & Завършващ удар',
    rowGoalsScored: 'Отбелязани голове',
    rowGoalAssists: 'Голови асистенции',
    rowShotsTotalOn: 'Общо удари / Точни удари',
    rowShotAccuracy: 'Точност на ударите',
    rowPenaltiesScoredMissed: 'Дузпи (Вкарани / Пропуснати)',
    cardPlaymakingTitle: '🎯 Креативност, Пасове & Дрибъл',
    rowTotalPasses: 'Общо пасове',
    rowKeyPassesChances: 'Ключови пасове (Голови положения)',
    rowDribblesSuccessAtt: 'Успешни дрибъли / Опити',
    rowDribbleSuccessRate: 'Успеваемост при дрибъл',
    rowFoulsDrawn: 'Спечелени фалове',
    cardDefenseTitle: '🛡️ Защита, Единоборства & Дисциплина',
    rowTacklesTotal: 'Шпагати / Отнети топки',
    rowInterceptions: 'Пресечени пасове',
    rowDuelsWon: 'Спечелени единоборства',
    rowFoulsCommitted: 'Извършени нарушения',
    rowYellowRedCards: 'Жълти / Червени картони',
    transfersTitle: 'Пълна трансферна история',
    transfersSub: 'Всички официални трансфери и наеми в кариерата на футболиста (кликни върху отбор за неговия профил)',
    noTransfers: 'Няма регистрирани трансфери за този футболист.',
    fromClub: 'ОТ КЛУБ',
    toClub: 'В КЛУБ',
    transferDefault: 'Трансфер',
    trophiesTitle: 'Спечелени трофеи и отличия',
    trophiesSub: 'Всички шампионски титли, купи и финали в кариерата на футболиста',
    noTrophies: 'Няма регистрирани трофеи и финали за този футболист.',
    championBadge: 'Шампион',
    sidelinedTitle: 'История на контузиите и наказанията',
    sidelinedSub: 'Хронологичен архив на всички контузии, заболявания и дисциплинарни наказания',
    noSidelined: 'Няма регистрирани контузии или наказания за този футболист.',
    officialAbsence: 'Официално регистрирано отсъствие',
    fromDate: 'От:',
    toDate: 'До:',
    activeInjury: 'Активна',
    posGK: 'Вратар (GK)',
    posDF: 'Защитник (DF)',
    posMF: 'Полузащитник (MF)',
    posFW: 'Нападател (FW)',
  },
  en: {
    home: 'Home',
    back: '← Back',
    searchPlaceholder: '🔍 Search any player by name...',
    searchingGlobal: 'Searching global player database...',
    noPlayersFound: 'No players found for',
    injuredBadge: '🏥 Injured / Sidelined',
    nationality: 'Nationality',
    age: 'Age',
    yearsSuffix: 'y',
    birthPlace: 'Place of Birth',
    height: 'Height',
    weight: 'Weight',
    wonTrophies: 'trophies won',
    matchesStarter: 'MATCHES (STARTER)',
    goalsAssists: 'GOALS / ASSISTS',
    shotsOnTarget: 'SHOTS (ON TARGET)',
    keyPasses: 'KEY PASSES',
    penScored: 'Penalties',
    dribblesSub: 'Dribbles',
    duelsSub: 'Duels',
    tabStats: 'Competition Stats',
    tabTransfers: 'Transfer History',
    tabTrophies: 'Trophies & Honours',
    tabSidelined: 'Injuries & Sidelined',
    seasonLabel: 'Season:',
    currentSeason: 'Current',
    loadingDossier: 'Loading official dossier, season statistics, transfers and trophies for',
    errorSearchHint: 'Use the search bar in the top right to search for any player by name.',
    seasonStatsTitle: 'Seasonal Statistics by League & Competition',
    seasonStatsSub: 'Click on any competition or club to open its official profile',
    noStatsForSeason: 'No recorded statistics for the selected season. Choose another season from the top-right buttons (e.g. 2024/25 or 2023/24).',
    thTournament: 'COMPETITION',
    thClub: 'CLUB',
    thMatches: 'APPS (START)',
    thMinutes: 'MINUTES',
    thGoals: 'GOALS',
    thAssists: 'ASSISTS',
    thShots: 'SHOTS (ON)',
    thKeyPasses: 'KEY PASSES',
    thDribbles: 'DRIBBLES',
    thDuels: 'DUELS',
    thCards: 'CARDS',
    thRating: 'RATING',
    cardAttackTitle: '⚽ Attacking & Finishing',
    rowGoalsScored: 'Goals Scored',
    rowGoalAssists: 'Goal Assists',
    rowShotsTotalOn: 'Total Shots / Shots on Target',
    rowShotAccuracy: 'Shot Accuracy',
    rowPenaltiesScoredMissed: 'Penalties (Scored / Missed)',
    cardPlaymakingTitle: '🎯 Playmaking, Passing & Dribbles',
    rowTotalPasses: 'Total Passes',
    rowKeyPassesChances: 'Key Passes (Chances Created)',
    rowDribblesSuccessAtt: 'Successful Dribbles / Attempts',
    rowDribbleSuccessRate: 'Dribble Success Rate',
    rowFoulsDrawn: 'Fouls Drawn',
    cardDefenseTitle: '🛡️ Defending, Duels & Discipline',
    rowTacklesTotal: 'Tackles Won',
    rowInterceptions: 'Interceptions',
    rowDuelsWon: 'Duels Won',
    rowFoulsCommitted: 'Fouls Committed',
    rowYellowRedCards: 'Yellow / Red Cards',
    transfersTitle: 'Complete Transfer History',
    transfersSub: 'All official transfers and loan moves in the player career (click any club to view its profile)',
    noTransfers: 'No recorded transfers for this player.',
    fromClub: 'FROM CLUB',
    toClub: 'TO CLUB',
    transferDefault: 'Transfer',
    trophiesTitle: 'Trophies & Career Honours',
    trophiesSub: 'All championship titles, domestic cups and finals in the player career',
    noTrophies: 'No recorded trophies or finals for this player.',
    championBadge: 'Winner',
    sidelinedTitle: 'Injury & Suspension History',
    sidelinedSub: 'Chronological archive of all recorded injuries, illnesses and suspensions',
    noSidelined: 'No recorded injuries or suspensions for this player.',
    officialAbsence: 'Officially recorded absence',
    fromDate: 'From:',
    toDate: 'To:',
    activeInjury: 'Active',
    posGK: 'Goalkeeper (GK)',
    posDF: 'Defender (DF)',
    posMF: 'Midfielder (MF)',
    posFW: 'Forward (FW)',
  },
  es: {
    home: 'Inicio',
    back: '← Volver',
    searchPlaceholder: '🔍 Buscar cualquier jugador...',
    searchingGlobal: 'Buscando en la base global de jugadores...',
    noPlayersFound: 'No se encontraron jugadores para',
    injuredBadge: '🏥 Lesionado / Baja',
    nationality: 'Nacionalidad',
    age: 'Edad',
    yearsSuffix: 'años',
    birthPlace: 'Lugar de nacimiento',
    height: 'Altura',
    weight: 'Peso',
    wonTrophies: 'trofeos ganados',
    matchesStarter: 'PARTIDOS (TITULAR)',
    goalsAssists: 'GOLES / ASISTENCIAS',
    shotsOnTarget: 'TIROS (A PUERTA)',
    keyPasses: 'PASES CLAVE',
    penScored: 'Penaltis',
    dribblesSub: 'Regates',
    duelsSub: 'Duelos',
    tabStats: 'Estadísticas por Torneo',
    tabTransfers: 'Historial de Fichajes',
    tabTrophies: 'Trofeos y Palmarés',
    tabSidelined: 'Lesiones y Bajas',
    seasonLabel: 'Temporada:',
    currentSeason: 'Actual',
    loadingDossier: 'Cargando perfil completo, estadísticas, fichajes y trofeos de',
    errorSearchHint: 'Puedes usar el buscador arriba a la derecha para buscar al jugador por su nombre.',
    seasonStatsTitle: 'Estadísticas de la Temporada por Competición',
    seasonStatsSub: 'Haz clic en cualquier torneo o club para abrir su perfil oficial',
    noStatsForSeason: 'No hay estadísticas registradas para la temporada seleccionada. Elige otra temporada arriba a la derecha.',
    thTournament: 'TORNEO',
    thClub: 'CLUB',
    thMatches: 'PART. (TIT.)',
    thMinutes: 'MINUTOS',
    thGoals: 'GOLES',
    thAssists: 'ASIST.',
    thShots: 'TIROS (PUERTA)',
    thKeyPasses: 'PASES CLAVE',
    thDribbles: 'REGATES',
    thDuels: 'DUELOS',
    thCards: 'TARJETAS',
    thRating: 'RATING',
    cardAttackTitle: '⚽ Ataque y Definición',
    rowGoalsScored: 'Goles Marcados',
    rowGoalAssists: 'Asistencias de Gol',
    rowShotsTotalOn: 'Tiros Totales / A Puerta',
    rowShotAccuracy: 'Precisión de Tiro',
    rowPenaltiesScoredMissed: 'Penaltis (Anotados / Fallados)',
    cardPlaymakingTitle: '🎯 Creación, Pases y Regates',
    rowTotalPasses: 'Pases Totales',
    rowKeyPassesChances: 'Pases Clave (Ocasiones)',
    rowDribblesSuccessAtt: 'Regates Exitosos / Intentos',
    rowDribbleSuccessRate: 'Éxito en Regates',
    rowFoulsDrawn: 'Faltas Recibidas',
    cardDefenseTitle: '🛡️ Defensa, Duelos y Disciplina',
    rowTacklesTotal: 'Entradas Ganadas',
    rowInterceptions: 'Intercepciones',
    rowDuelsWon: 'Duelos Ganados',
    rowFoulsCommitted: 'Faltas Cometidas',
    rowYellowRedCards: 'Tarjetas Amarillas / Rojas',
    transfersTitle: 'Historial Completo de Fichajes',
    transfersSub: 'Todos los traspasos y cesiones oficiales en la carrera del jugador',
    noTransfers: 'No hay traspasos registrados para este jugador.',
    fromClub: 'CLUB ORIGEN',
    toClub: 'CLUB DESTINO',
    transferDefault: 'Traspaso',
    trophiesTitle: 'Trofeos y Palmarés',
    trophiesSub: 'Todos los títulos de liga, copas y finales en la carrera del jugador',
    noTrophies: 'No hay trofeos registrados para este jugador.',
    championBadge: 'Campeón',
    sidelinedTitle: 'Historial de Lesiones y Sanciones',
    sidelinedSub: 'Archivo cronológico de todas las lesiones, bajas y sanciones',
    noSidelined: 'No hay lesiones registradas para este jugador.',
    officialAbsence: 'Ausencia oficial registrada',
    fromDate: 'Desde:',
    toDate: 'Hasta:',
    activeInjury: 'Activa',
    posGK: 'Portero (GK)',
    posDF: 'Defensa (DF)',
    posMF: 'Centrocampista (MF)',
    posFW: 'Delantero (FW)',
  },
  de: {
    home: 'Start',
    back: '← Zurück',
    searchPlaceholder: '🔍 Spieler nach Namen suchen...',
    searchingGlobal: 'Suche in der globalen Spielerdatenbank...',
    noPlayersFound: 'Keine Spieler gefunden für',
    injuredBadge: '🏥 Verletzt / Ausfall',
    nationality: 'Nationalität',
    age: 'Alter',
    yearsSuffix: 'J.',
    birthPlace: 'Geburtsort',
    height: 'Größe',
    weight: 'Gewicht',
    wonTrophies: 'gewonnene Titel',
    matchesStarter: 'SPIELE (STARTELF)',
    goalsAssists: 'TORE / VORLAGEN',
    shotsOnTarget: 'SCHÜSSE (AUFS TOR)',
    keyPasses: 'SCHLÜSSELPÄSSE',
    penScored: 'Elfmeter',
    dribblesSub: 'Dribblings',
    duelsSub: 'Zweikämpfe',
    tabStats: 'Wettbewerbs-Statistik',
    tabTransfers: 'Transferhistorie',
    tabTrophies: 'Titel & Erfolge',
    tabSidelined: 'Verletzungen',
    seasonLabel: 'Saison:',
    currentSeason: 'Aktuell',
    loadingDossier: 'Lade Spielerprofil, Saisonstatistiken, Transfers und Titel für',
    errorSearchHint: 'Nutzen Sie das Suchfeld oben rechts, um nach einem Spieler zu suchen.',
    seasonStatsTitle: 'Saisonstatistik nach Liga & Wettbewerb',
    seasonStatsSub: 'Klicken Sie auf einen Wettbewerb oder Verein, um das offizielle Profil zu öffnen',
    noStatsForSeason: 'Keine Statistiken für die gewählte Saison vorhanden. Wählen Sie oben rechts eine andere Saison (z.B. 2024/25).',
    thTournament: 'WETTBEWERB',
    thClub: 'VEREIN',
    thMatches: 'SPIELE (START)',
    thMinutes: 'MINUTEN',
    thGoals: 'TORE',
    thAssists: 'VORL.',
    thShots: 'SCHÜSSE (TOR)',
    thKeyPasses: 'KEY-PÄSSE',
    thDribbles: 'DRIBBLINGS',
    thDuels: 'ZWEIKÄMPFE',
    thCards: 'KARTEN',
    thRating: 'RATING',
    cardAttackTitle: '⚽ Angriff & Abschluss',
    rowGoalsScored: 'Erzielte Tore',
    rowGoalAssists: 'Torvorlagen',
    rowShotsTotalOn: 'Schüsse Gesamt / Aufs Tor',
    rowShotAccuracy: 'Schussgenauigkeit',
    rowPenaltiesScoredMissed: 'Elfmeter (Verwandelt / Verschossen)',
    cardPlaymakingTitle: '🎯 Spielaufbau, Pässe & Dribblings',
    rowTotalPasses: 'Pässe Gesamt',
    rowKeyPassesChances: 'Schlüsselpässe (Torvorbereitungen)',
    rowDribblesSuccessAtt: 'Erfolgreiche Dribblings / Versuche',
    rowDribbleSuccessRate: 'Dribbling-Erfolgsquote',
    rowFoulsDrawn: 'Gezogene Fouls',
    cardDefenseTitle: '🛡️ Defensive, Zweikämpfe & Disziplin',
    rowTacklesTotal: 'Tacklings',
    rowInterceptions: 'Abgefangene Bälle',
    rowDuelsWon: 'Gewonnene Zweikämpfe',
    rowFoulsCommitted: 'Begangene Fouls',
    rowYellowRedCards: 'Gelbe / Rote Karten',
    transfersTitle: 'Komplette Transferhistorie',
    transfersSub: 'Alle offiziellen Transfers und Leihen in der Spielerkarriere',
    noTransfers: 'Keine registrierten Transfers für diesen Spieler.',
    fromClub: 'ABGEBENDER KLUB',
    toClub: 'NEUER KLUB',
    transferDefault: 'Transfer',
    trophiesTitle: 'Titel & Erfolge',
    trophiesSub: 'Alle Meisterschaften, Pokalsiege und Finals in der Karriere',
    noTrophies: 'Keine registrierten Titel für diesen Spieler.',
    championBadge: 'Sieger',
    sidelinedTitle: 'Verletzungs- & Sperrenhistorie',
    sidelinedSub: 'Chronologisches Archiv aller Verletzungen und Sperren',
    noSidelined: 'Keine registrierten Verletzungen für diesen Spieler.',
    officialAbsence: 'Offiziell registrierter Ausfall',
    fromDate: 'Von:',
    toDate: 'Bis:',
    activeInjury: 'Aktiv',
    posGK: 'Torwart (GK)',
    posDF: 'Verteidiger (DF)',
    posMF: 'Mittelfeld (MF)',
    posFW: 'Stürmer (FW)',
  },
  it: {
    home: 'Home',
    back: '← Indietro',
    searchPlaceholder: '🔍 Cerca qualsiasi giocatore...',
    searchingGlobal: 'Ricerca nel database globale giocatori...',
    noPlayersFound: 'Nessun giocatore trovato per',
    injuredBadge: '🏥 Infortunato / Indisponibile',
    nationality: 'Nazionalità',
    age: 'Età',
    yearsSuffix: 'anni',
    birthPlace: 'Luogo di nascita',
    height: 'Altezza',
    weight: 'Peso',
    wonTrophies: 'trofei vinti',
    matchesStarter: 'PRESENZE (TITOLARE)',
    goalsAssists: 'GOL / ASSIST',
    shotsOnTarget: 'TIRI (IN PORTA)',
    keyPasses: 'PASSAGGI CHIAVE',
    penScored: 'Rigori',
    dribblesSub: 'Dribbling',
    duelsSub: 'Duelli',
    tabStats: 'Statistiche per Torneo',
    tabTransfers: 'Storico Trasferimenti',
    tabTrophies: 'Trofei e Palmarès',
    tabSidelined: 'Infortuni e Assenze',
    seasonLabel: 'Stagione:',
    currentSeason: 'Attuale',
    loadingDossier: 'Caricamento profilo completo, statistiche, trasferimenti e trofei per',
    errorSearchHint: 'Usa la barra di ricerca in alto a destra per cercare qualsiasi giocatore.',
    seasonStatsTitle: 'Statistiche Stagionali per Campionato e Coppa',
    seasonStatsSub: 'Clicca su un torneo o una squadra per aprire il profilo ufficiale',
    noStatsForSeason: 'Nessuna statistica registrata per la stagione selezionata. Scegli un’altra stagione in alto a destra.',
    thTournament: 'TORNEO',
    thClub: 'SQUADRA',
    thMatches: 'PRES. (TIT.)',
    thMinutes: 'MINUTI',
    thGoals: 'GOL',
    thAssists: 'ASSIST',
    thShots: 'TIRI (PORTA)',
    thKeyPasses: 'PASS. CHIAVE',
    thDribbles: 'DRIBBLING',
    thDuels: 'DUELLI',
    thCards: 'CARTELLINI',
    thRating: 'RATING',
    cardAttackTitle: '⚽ Attacco e Finalizzazione',
    rowGoalsScored: 'Gol Segnati',
    rowGoalAssists: 'Assist',
    rowShotsTotalOn: 'Tiri Totali / In Porta',
    rowShotAccuracy: 'Precisione Tiri',
    rowPenaltiesScoredMissed: 'Rigori (Segnati / Sbagliati)',
    cardPlaymakingTitle: '🎯 Regia, Passaggi e Dribbling',
    rowTotalPasses: 'Passaggi Totali',
    rowKeyPassesChances: 'Passaggi Chiave (Occasioni)',
    rowDribblesSuccessAtt: 'Dribbling Riusciti / Tentati',
    rowDribbleSuccessRate: '% Successo Dribbling',
    rowFoulsDrawn: 'Falli Subiti',
    cardDefenseTitle: '🛡️ Difesa, Duelli e Disciplina',
    rowTacklesTotal: 'Contrasti Vinti',
    rowInterceptions: 'Palloni Intercettati',
    rowDuelsWon: 'Duelli Vinti',
    rowFoulsCommitted: 'Falli Commessi',
    rowYellowRedCards: 'Cartellini Gialli / Rossi',
    transfersTitle: 'Storico Completo Trasferimenti',
    transfersSub: 'Tutti i trasferimenti ufficiali e i prestiti nella carriera del giocatore',
    noTransfers: 'Nessun trasferimento registrato per questo giocatore.',
    fromClub: 'DA SQUADRA',
    toClub: 'A SQUADRA',
    transferDefault: 'Trasferimento',
    trophiesTitle: 'Trofei e Palmarès',
    trophiesSub: 'Tutti i campionati, le coppe e le finali in carriera',
    noTrophies: 'Nessun trofeo registrato per questo giocatore.',
    championBadge: 'Vincitore',
    sidelinedTitle: 'Storico Infortuni e Squalifiche',
    sidelinedSub: 'Archivio cronologico di tutti gli infortuni e le squalifiche',
    noSidelined: 'Nessun infortunio registrato per questo giocatore.',
    officialAbsence: 'Assenza ufficiale registrata',
    fromDate: 'Dal:',
    toDate: 'Al:',
    activeInjury: 'Attivo',
    posGK: 'Portiere (GK)',
    posDF: 'Difensore (DF)',
    posMF: 'Centrocampista (MF)',
    posFW: 'Attaccante (FW)',
  },
  pt: {
    home: 'Início',
    back: '← Voltar',
    searchPlaceholder: '🔍 Pesquisar qualquer jogador...',
    searchingGlobal: 'Pesquisando no banco de dados global de jogadores...',
    noPlayersFound: 'Nenhum jogador encontrado para',
    injuredBadge: '🏥 Lesionado / Indisponível',
    nationality: 'Nacionalidade',
    age: 'Idade',
    yearsSuffix: 'anos',
    birthPlace: 'Local de nascimento',
    height: 'Altura',
    weight: 'Peso',
    wonTrophies: 'troféus conquistados',
    matchesStarter: 'JOGOS (TITULAR)',
    goalsAssists: 'GOLS / ASSISTÊNCIAS',
    shotsOnTarget: 'CHUTES (NO GOL)',
    keyPasses: 'PASSES DECISIVOS',
    penScored: 'Pênaltis',
    dribblesSub: 'Dribles',
    duelsSub: 'Duelos',
    tabStats: 'Estatísticas por Torneio',
    tabTransfers: 'Histórico de Transferências',
    tabTrophies: 'Troféus e Títulos',
    tabSidelined: 'Lesões e Ausências',
    seasonLabel: 'Temporada:',
    currentSeason: 'Atual',
    loadingDossier: 'Carregando perfil completo, estatísticas, transferências e troféus de',
    errorSearchHint: 'Use a busca no canto superior direito para procurar qualquer jogador.',
    seasonStatsTitle: 'Estatísticas da Temporada por Campeonato e Copa',
    seasonStatsSub: 'Clique em qualquer competição ou clube para abrir o perfil oficial',
    noStatsForSeason: 'Nenhuma estatística registrada para a temporada selecionada. Escolha outra temporada acima à direita.',
    thTournament: 'TORNEIO',
    thClub: 'CLUBE',
    thMatches: 'JOGOS (TIT.)',
    thMinutes: 'MINUTOS',
    thGoals: 'GOLS',
    thAssists: 'ASSIST.',
    thShots: 'CHUTES (GOL)',
    thKeyPasses: 'PASSES DEC.',
    thDribbles: 'DRIBLES',
    thDuels: 'DUELOS',
    thCards: 'CARTÕES',
    thRating: 'NOTA',
    cardAttackTitle: '⚽ Ataque e Finalização',
    rowGoalsScored: 'Gols Marcados',
    rowGoalAssists: 'Assistências',
    rowShotsTotalOn: 'Finalizações Totais / No Gol',
    rowShotAccuracy: 'Precisão de Finalização',
    rowPenaltiesScoredMissed: 'Pênaltis (Convertidos / Perdidos)',
    cardPlaymakingTitle: '🎯 Criação, Passes e Dribles',
    rowTotalPasses: 'Total de Passes',
    rowKeyPassesChances: 'Passes Decisivos (Chances)',
    rowDribblesSuccessAtt: 'Dribles Certos / Tentativas',
    rowDribbleSuccessRate: '% Sucesso em Dribles',
    rowFoulsDrawn: 'Faltas Sofridas',
    cardDefenseTitle: '🛡️ Defesa, Duelos e Disciplina',
    rowTacklesTotal: 'Desarmes',
    rowInterceptions: 'Interceptações',
    rowDuelsWon: 'Duelos Ganhos',
    rowFoulsCommitted: 'Faltas Cometidas',
    rowYellowRedCards: 'Cartões Amarelos / Vermelhos',
    transfersTitle: 'Histórico Completo de Transferências',
    transfersSub: 'Todas as transferências oficiais e empréstimos na carreira do jogador',
    noTransfers: 'Nenhuma transferência registrada para este jogador.',
    fromClub: 'CLUBE ORIGEM',
    toClub: 'CLUBE DESTINO',
    transferDefault: 'Transferência',
    trophiesTitle: 'Troféus e Títulos Conquistados',
    trophiesSub: 'Todos os títulos de liga, copas e finais na carreira do jogador',
    noTrophies: 'Nenhum troféu registrado para este jogador.',
    championBadge: 'Campeão',
    sidelinedTitle: 'Histórico de Lesões e Suspensões',
    sidelinedSub: 'Arquivo cronológico de todas as lesões e suspensões',
    noSidelined: 'Nenhuma lesão registrada para este jogador.',
    officialAbsence: 'Ausência oficial registrada',
    fromDate: 'De:',
    toDate: 'Até:',
    activeInjury: 'Ativa',
    posGK: 'Goleiro (GK)',
    posDF: 'Defensor (DF)',
    posMF: 'Meio-campista (MF)',
    posFW: 'Atacante (FW)',
  },
  fr: {
    home: 'Accueil',
    back: '← Retour',
    searchPlaceholder: '🔍 Rechercher un joueur...',
    searchingGlobal: 'Recherche dans la base mondiale de joueurs...',
    noPlayersFound: 'Aucun joueur trouvé pour',
    injuredBadge: '🏥 Blessé / Indisponible',
    nationality: 'Nationalité',
    age: 'Âge',
    yearsSuffix: 'ans',
    birthPlace: 'Lieu de naissance',
    height: 'Taille',
    weight: 'Poids',
    wonTrophies: 'trophées remportés',
    matchesStarter: 'MATCHS (TITULAIRE)',
    goalsAssists: 'BUTS / PASSES DÉC.',
    shotsOnTarget: 'TIRS (CADRÉS)',
    keyPasses: 'PASSES CLÉS',
    penScored: 'Penaltys',
    dribblesSub: 'Dribbles',
    duelsSub: 'Duels',
    tabStats: 'Stats par Compétition',
    tabTransfers: 'Historique des Transferts',
    tabTrophies: 'Trophées et Palmarès',
    tabSidelined: 'Blessures et Absences',
    seasonLabel: 'Saison :',
    currentSeason: 'Actuelle',
    loadingDossier: 'Chargement du profil officiel, des statistiques, transferts et trophées de',
    errorSearchHint: 'Utilisez la barre de recherche en haut à droite pour chercher un joueur par son nom.',
    seasonStatsTitle: 'Statistiques Saisonnières par Championnat et Coupe',
    seasonStatsSub: 'Cliquez sur une compétition ou un club pour ouvrir son profil officiel',
    noStatsForSeason: 'Aucune statistique enregistrée pour la saison sélectionnée. Choisissez une autre saison en haut à droite (ex. 2024/25).',
    thTournament: 'COMPÉTITION',
    thClub: 'CLUB',
    thMatches: 'MATCHS (TIT.)',
    thMinutes: 'MINUTES',
    thGoals: 'BUTS',
    thAssists: 'PASSES D.',
    thShots: 'TIRS (CADRÉS)',
    thKeyPasses: 'PASSES CLÉS',
    thDribbles: 'DRIBBLES',
    thDuels: 'DUELS',
    thCards: 'CARTONS',
    thRating: 'NOTE',
    cardAttackTitle: '⚽ Attaque & Finition',
    rowGoalsScored: 'Buts Marqués',
    rowGoalAssists: 'Passes Décisives',
    rowShotsTotalOn: 'Tirs Totaux / Tirs Cadrés',
    rowShotAccuracy: 'Précision des Tirs',
    rowPenaltiesScoredMissed: 'Penaltys (Marqués / Manqués)',
    cardPlaymakingTitle: '🎯 Création, Passes & Dribbles',
    rowTotalPasses: 'Passes Totales',
    rowKeyPassesChances: 'Passes Clés (Occasions Créées)',
    rowDribblesSuccessAtt: 'Dribbles Réussis / Tentés',
    rowDribbleSuccessRate: '% de Réussite aux Dribbles',
    rowFoulsDrawn: 'Fautes Subies',
    cardDefenseTitle: '🛡️ Défense, Duels & Discipline',
    rowTacklesTotal: 'Tacles Réussis',
    rowInterceptions: 'Interceptions',
    rowDuelsWon: 'Duels Gagnés',
    rowFoulsCommitted: 'Fautes Commises',
    rowYellowRedCards: 'Cartons Jaunes / Rouges',
    transfersTitle: 'Historique Complet des Transferts',
    transfersSub: 'Tous les transferts officiels et prêts dans la carrière du joueur (cliquez sur un club pour voir son profil)',
    noTransfers: 'Aucun transfert enregistré pour ce joueur.',
    fromClub: 'CLUB DÉPART',
    toClub: 'CLUB ARRIVÉE',
    transferDefault: 'Transfert',
    trophiesTitle: 'Trophées et Palmarès',
    trophiesSub: 'Tous les titres de champion, coupes et finales dans la carrière du joueur',
    noTrophies: 'Aucun trophée enregistré pour ce joueur.',
    championBadge: 'Vainqueur',
    sidelinedTitle: 'Historique des Blessures et Suspensions',
    sidelinedSub: 'Archive chronologique de toutes les blessures et suspensions',
    noSidelined: 'Aucune blessure ou suspension enregistrée pour ce joueur.',
    officialAbsence: 'Absence officiellement enregistrée',
    fromDate: 'Du :',
    toDate: 'Au :',
    activeInjury: 'Active',
    posGK: 'Gardien (GK)',
    posDF: 'Défenseur (DF)',
    posMF: 'Milieu (MF)',
    posFW: 'Attaquant (FW)',
  },
  tr: {
    home: 'Ana Sayfa',
    back: '← Geri',
    searchPlaceholder: '🔍 Oyuncu adına göre ara...',
    searchingGlobal: 'Küresel oyuncu veritabanında aranıyor...',
    noPlayersFound: 'Oyuncu bulunamadı:',
    injuredBadge: '🏥 Sakat / Kadro Dışı',
    nationality: 'Uyruk',
    age: 'Yaş',
    yearsSuffix: 'yaş',
    birthPlace: 'Doğum Yeri',
    height: 'Boy',
    weight: 'Kilo',
    wonTrophies: 'kazanılan kupa',
    matchesStarter: 'MAÇLAR (İLK 11)',
    goalsAssists: 'GOL / ASİST',
    shotsOnTarget: 'ŞUT (İSABETLİ)',
    keyPasses: 'KİLİT PAS',
    penScored: 'Penaltı',
    dribblesSub: 'Çalım',
    duelsSub: 'İkili Mücadele',
    tabStats: 'Turnuva İstatistikleri',
    tabTransfers: 'Transfer Geçmişi',
    tabTrophies: 'Kupalar ve Başarılar',
    tabSidelined: 'Sakatlık Geçmişi',
    seasonLabel: 'Sezon:',
    currentSeason: 'Güncel',
    loadingDossier: 'Oyuncu profili, sezon istatistikleri, transferler ve kupalar yükleniyor:',
    errorSearchHint: 'Sağ üstteki arama kutusunu kullanarak oyuncuyu adıyla arayabilirsiniz.',
    seasonStatsTitle: 'Lig ve Turnuvalara Göre Sezon İstatistikleri',
    seasonStatsSub: 'Resmi profilini açmak için herhangi bir turnuvaya veya kulübe tıklayın',
    noStatsForSeason: 'Seçilen sezon için kayıtlı istatistik bulunamadı. Sağ üstten başka bir sezon seçin (örn. 2024/25).',
    thTournament: 'TURNUVA',
    thClub: 'KULÜP',
    thMatches: 'MAÇ (İLK 11)',
    thMinutes: 'DAKİKA',
    thGoals: 'GOL',
    thAssists: 'ASİST',
    thShots: 'ŞUT (İSABET)',
    thKeyPasses: 'KİLİT PAS',
    thDribbles: 'ÇALIM',
    thDuels: 'İKİLİ MÜC.',
    thCards: 'KARTLAR',
    thRating: 'PUAN',
    cardAttackTitle: '⚽ Hücum ve Bitiricilik',
    rowGoalsScored: 'Atılan Goller',
    rowGoalAssists: 'Asistler',
    rowShotsTotalOn: 'Toplam Şut / İsabetli Şut',
    rowShotAccuracy: 'Şut İsabet Oranı',
    rowPenaltiesScoredMissed: 'Penaltılar (Atılan / Kaçan)',
    cardPlaymakingTitle: '🎯 Oyun Kurma, Pas ve Çalım',
    rowTotalPasses: 'Toplam Pas',
    rowKeyPassesChances: 'Kilit Pas (Gol Pozisyonu)',
    rowDribblesSuccessAtt: 'Başarılı Çalım / Deneme',
    rowDribbleSuccessRate: 'Çalım Başarı Oranı',
    rowFoulsDrawn: 'Kazanılan Faul',
    cardDefenseTitle: '🛡️ Savunma, İkili Mücadele ve Disiplin',
    rowTacklesTotal: 'Top Çalma',
    rowInterceptions: 'Pas Arası',
    rowDuelsWon: 'Kazanılan İkili Mücadele',
    rowFoulsCommitted: 'Yapılan Faul',
    rowYellowRedCards: 'Sarı / Kırmızı Kartlar',
    transfersTitle: 'Tüm Transfer Geçmişi',
    transfersSub: 'Oyuncunun kariyerindeki tüm resmi transferler ve kiralamalar',
    noTransfers: 'Bu oyuncu için kayıtlı transfer bulunamadı.',
    fromClub: 'ESKİ KULÜP',
    toClub: 'YENİ KULÜP',
    transferDefault: 'Transfer',
    trophiesTitle: 'Kazanılan Kupalar ve Başarılar',
    trophiesSub: 'Oyuncunun kariyerindeki tüm şampiyonluklar, kupalar ve finaller',
    noTrophies: 'Bu oyuncu için kayıtlı kupa bulunamadı.',
    championBadge: 'Şampiyon',
    sidelinedTitle: 'Sakatlık ve Ceza Geçmişi',
    sidelinedSub: 'Tüm sakatlıkların ve cezaların kronolojik arşivi',
    noSidelined: 'Bu oyuncu için kayıtlı sakatlık bulunamadı.',
    officialAbsence: 'Resmi kayıtlı eksiklik',
    fromDate: 'Başlangıç:',
    toDate: 'Bitiş:',
    activeInjury: 'Aktif',
    posGK: 'Kaleci (GK)',
    posDF: 'Defans (DF)',
    posMF: 'Orta Saha (MF)',
    posFW: 'Forvet (FW)',
  },
  pl: {
    home: 'Start',
    back: '← Wstecz',
    searchPlaceholder: '🔍 Szukaj piłkarza po nazwisku...',
    searchingGlobal: 'Wyszukiwanie w globalnej bazie piłkarzy...',
    noPlayersFound: 'Nie znaleziono piłkarzy dla',
    injuredBadge: '🏥 Kontuzjowany / Poza kadrą',
    nationality: 'Narodowość',
    age: 'Wiek',
    yearsSuffix: 'l.',
    birthPlace: 'Miejsce urodzenia',
    height: 'Wzrost',
    weight: 'Waga',
    wonTrophies: 'zdobyte trofea',
    matchesStarter: 'MECZE (1. SKŁAD)',
    goalsAssists: 'GOLE / ASYSTY',
    shotsOnTarget: 'STRZAŁY (CELNE)',
    keyPasses: 'KLUCZOWE PODANIA',
    penScored: 'Karne',
    dribblesSub: 'Dryblingi',
    duelsSub: 'Pojedynki',
    tabStats: 'Statystyki w Rozgrywkach',
    tabTransfers: 'Historia Transferów',
    tabTrophies: 'Trofea i Sukcesy',
    tabSidelined: 'Kontuzje i Absencje',
    seasonLabel: 'Sezon:',
    currentSeason: 'Aktualny',
    loadingDossier: 'Ładowanie pełnego profilu, statystyk sezonowych, transferów i trofeów dla',
    errorSearchHint: 'Użyj wyszukiwarki w prawym górnym rogu, aby wyszukać piłkarza po nazwisku.',
    seasonStatsTitle: 'Statystyki Sezonowe według Lig i Rozgrywek',
    seasonStatsSub: 'Kliknij na rozgrywki lub klub, aby otworzyć ich oficjalny profil',
    noStatsForSeason: 'Brak zapisanych statystyk dla wybranego sezonu. Wybierz inny sezon z przycisków w prawym górnym rogu (np. 2024/25).',
    thTournament: 'ROZGRYWKI',
    thClub: 'KLUB',
    thMatches: 'MECZE (1. SKŁ.)',
    thMinutes: 'MINUTY',
    thGoals: 'GOLE',
    thAssists: 'ASYSTY',
    thShots: 'STRZAŁY (CEL.)',
    thKeyPasses: 'KLUCZ. POD.',
    thDribbles: 'DRYBLINGI',
    thDuels: 'POJEDYNKI',
    thCards: 'KARTKI',
    thRating: 'OCENA',
    cardAttackTitle: '⚽ Atak i Wykończenie',
    rowGoalsScored: 'Strzelone Gole',
    rowGoalAssists: 'Asysty Bramkowe',
    rowShotsTotalOn: 'Strzały Ogółem / Celne',
    rowShotAccuracy: 'Celność Strzałów',
    rowPenaltiesScoredMissed: 'Rzuty Karne (Trafione / Nietrafione)',
    cardPlaymakingTitle: '🎯 Rozegranie, Podania i Drybling',
    rowTotalPasses: 'Podania Ogółem',
    rowKeyPassesChances: 'Kluczowe Podania (Okazje)',
    rowDribblesSuccessAtt: 'Udane Dryblingi / Próby',
    rowDribbleSuccessRate: 'Skuteczność Dryblingów',
    rowFoulsDrawn: 'Wywalczone Faule',
    cardDefenseTitle: '🛡️ Obrona, Pojedynki i Dyscyplina',
    rowTacklesTotal: 'Odbiory Piłki',
    rowInterceptions: 'Przechwyty',
    rowDuelsWon: 'Wygrane Pojedynki',
    rowFoulsCommitted: 'Popełnione Faule',
    rowYellowRedCards: 'Żółte / Czerwone Kartki',
    transfersTitle: 'Pełna Historia Transferów',
    transfersSub: 'Wszystkie oficjalne transfery i wypożyczenia w karierze zawodnika (kliknij klub, aby otworzyć profil)',
    noTransfers: 'Brak zarejestrowanych transferów dla tego zawodnika.',
    fromClub: 'Z KLUBU',
    toClub: 'DO KLUBU',
    transferDefault: 'Transfer',
    trophiesTitle: 'Zdobyte Trofea i Sukcesy',
    trophiesSub: 'Wszystkie tytuły mistrzowskie, puchary i finały w karierze zawodnika',
    noTrophies: 'Brak zarejestrowanych trofeów dla tego zawodnika.',
    championBadge: 'Mistrz',
    sidelinedTitle: 'Historia Kontuzji i Zawieszeń',
    sidelinedSub: 'Chronologiczne archiwum wszystkich kontuzji i zawieszeń',
    noSidelined: 'Brak zarejestrowanych kontuzji dla tego zawodnika.',
    officialAbsence: 'Oficjalnie zarejestrowana absencja',
    fromDate: 'Od:',
    toDate: 'Do:',
    activeInjury: 'Aktywna',
    posGK: 'Bramkarz (GK)',
    posDF: 'Obrońca (DF)',
    posMF: 'Pomocnik (MF)',
    posFW: 'Napastnik (FW)',
  },
  el: {
    home: 'Αρχική',
    back: '← Πίσω',
    searchPlaceholder: '🔍 Αναζήτηση παίκτη...',
    searchingGlobal: 'Αναζήτηση στην παγκόσμια βάση παικτών...',
    noPlayersFound: 'Δεν βρέθηκαν παίκτες για',
    injuredBadge: '🏥 Τραυματίας / Εκτός',
    nationality: 'Εθνικότητα',
    age: 'Ηλικία',
    yearsSuffix: 'ετ.',
    birthPlace: 'Τόπος γέννησης',
    height: 'Ύψος',
    weight: 'Βάρος',
    wonTrophies: 'τρόπαια',
    matchesStarter: 'ΑΓΩΝΕΣ (ΒΑΣΙΚΟΣ)',
    goalsAssists: 'ΓΚΟΛ / ΑΣΙΣΤ',
    shotsOnTarget: 'ΣΟΥΤ (ΣΤΗΝ ΕΣΤΙΑ)',
    keyPasses: 'ΠΑΣΕΣ ΚΛΕΙΔΙΑ',
    penScored: 'Πέναλτι',
    dribblesSub: 'Ντρίμπλες',
    duelsSub: 'Μονομαχίες',
    tabStats: 'Στατιστικά ανά Διοργάνωση',
    tabTransfers: 'Ιστορικό Μεταγραφών',
    tabTrophies: 'Τρόπαια & Διακρίσεις',
    tabSidelined: 'Τραυματισμοί',
    seasonLabel: 'Σεζόν:',
    currentSeason: 'Τρέχουσα',
    loadingDossier: 'Φόρτωση πλήρους προφίλ, στατιστικών, μεταγραφών και τροπαίων για',
    errorSearchHint: 'Χρησιμοποιήστε την αναζήτηση πάνω δεξιά για να βρείτε παίκτη με λατινικούς χαρακτήρες.',
    seasonStatsTitle: 'Στατιστικά Σεζόν ανά Πρωτάθλημα & Διοργάνωση',
    seasonStatsSub: 'Κάντε κλικ σε διοργάνωση ή ομάδα για να ανοίξετε το επίσημο προφίλ',
    noStatsForSeason: 'Δεν υπάρχουν στατιστικά για την επιλεγμένη σεζόν. Επιλέξτε άλλη σεζόν πάνω δεξιά.',
    thTournament: 'ΔΙΟΡΓΑΝΩΣΗ',
    thClub: 'ΟΜΑΔΑ',
    thMatches: 'ΑΓ. (ΒΑΣ.)',
    thMinutes: 'ΛΕΠΤΑ',
    thGoals: 'ΓΚΟΛ',
    thAssists: 'ΑΣΙΣΤ',
    thShots: 'ΣΟΥΤ (ΕΣΤΙΑ)',
    thKeyPasses: 'ΠΑΣΕΣ ΚΛ.',
    thDribbles: 'ΝΤΡΙΜΠΛΕΣ',
    thDuels: 'ΜΟΝΟΜΑΧΙΕΣ',
    thCards: 'ΚΑΡΤΕΣ',
    thRating: 'ΒΑΘΜΟΣ',
    cardAttackTitle: '⚽ Επίθεση & Εκτέλεση',
    rowGoalsScored: 'Γκολ',
    rowGoalAssists: 'Ασίστ',
    rowShotsTotalOn: 'Συνολικά Σουτ / Στην Εστία',
    rowShotAccuracy: 'Ευστοχία Σουτ',
    rowPenaltiesScoredMissed: 'Πέναλτι (Εύστοχα / Άστοχα)',
    cardPlaymakingTitle: '🎯 Δημιουργία, Πάσες & Ντρίμπλες',
    rowTotalPasses: 'Συνολικές Πάσες',
    rowKeyPassesChances: 'Πάσες Κλειδιά (Ευκαιρίες)',
    rowDribblesSuccessAtt: 'Επιτυχημένες Ντρίμπλες / Προσπάθειες',
    rowDribbleSuccessRate: '% Επιτυχίας Ντρίμπλας',
    rowFoulsDrawn: 'Κερδισμένα Φάουλ',
    cardDefenseTitle: '🛡️ Άμυνα, Μονομαχίες & Πειθαρχία',
    rowTacklesTotal: 'Τάκλιν',
    rowInterceptions: 'Κλεψίματα',
    rowDuelsWon: 'Κερδισμένες Μονομαχίες',
    rowFoulsCommitted: 'Φάουλ',
    rowYellowRedCards: 'Κίτρινες / Κόκκινες Κάρτες',
    transfersTitle: 'Πλήρες Ιστορικό Μεταγραφών',
    transfersSub: 'Όλες οι επίσημες μεταγραφές και δανεισμοί στην καριέρα του παίκτη',
    noTransfers: 'Δεν υπάρχουν καταγεγραμμένες μεταγραφές.',
    fromClub: 'ΑΠΟ ΟΜΑΔΑ',
    toClub: 'ΣΕ ΟΜΑΔΑ',
    transferDefault: 'Μεταγραφή',
    trophiesTitle: 'Τρόπαια & Διακρίσεις',
    trophiesSub: 'Όλοι οι τίτλοι πρωταθλήματος, κύπελλα και τελικοί στην καριέρα του παίκτη',
    noTrophies: 'Δεν υπάρχουν καταγεγραμμένα τρόπαια.',
    championBadge: 'Πρωταθλητής',
    sidelinedTitle: 'Ιστορικό Τραυματισμών & Απουσιών',
    sidelinedSub: 'Χρονολογικό αρχείο όλων των τραυματισμών και τιμωριών',
    noSidelined: 'Δεν υπάρχουν καταγεγραμμένοι τραυματισμοί.',
    officialAbsence: 'Επίσημα καταγεγραμμένη απουσία',
    fromDate: 'Από:',
    toDate: 'Έως:',
    activeInjury: 'Ενεργός',
    posGK: 'Τερματοφύλακας (GK)',
    posDF: 'Αμυντικός (DF)',
    posMF: 'Μέσος (MF)',
    posFW: 'Επιθετικός (FW)',
  },
  ro: {
    home: 'Acasă',
    back: '← Înapoi',
    searchPlaceholder: '🔍 Caută orice jucător...',
    searchingGlobal: 'Se caută în baza globală de jucători...',
    noPlayersFound: 'Niciun jucător găsit pentru',
    injuredBadge: '🏥 Accidentat / Indisponibil',
    nationality: 'Naționalitate',
    age: 'Vârstă',
    yearsSuffix: 'ani',
    birthPlace: 'Locul nașterii',
    height: 'Înălțime',
    weight: 'Greutate',
    wonTrophies: 'trofee câștigate',
    matchesStarter: 'MECIURI (TITULAR)',
    goalsAssists: 'GOLURI / PASE DEC.',
    shotsOnTarget: 'ȘUTURI (PE POARTĂ)',
    keyPasses: 'PASE CHEIE',
    penScored: 'Penalty-uri',
    dribblesSub: 'Driblinguri',
    duelsSub: 'Dueluri',
    tabStats: 'Statistici pe Competiții',
    tabTransfers: 'Istoric Transferuri',
    tabTrophies: 'Trofee și Palmares',
    tabSidelined: 'Accidentări',
    seasonLabel: 'Sezon:',
    currentSeason: 'Actual',
    loadingDossier: 'Se încarcă profilul oficial, statisticile, transferurile și trofeele pentru',
    errorSearchHint: 'Folosește bara de căutare din dreapta sus pentru a căuta orice jucător.',
    seasonStatsTitle: 'Statistici Sezoniere pe Ligi și Competiții',
    seasonStatsSub: 'Apasă pe o competiție sau echipă pentru a deschide profilul oficial',
    noStatsForSeason: 'Nu există statistici pentru sezonul selectat. Alege alt sezon din dreapta sus (ex. 2024/25).',
    thTournament: 'COMPETIȚIE',
    thClub: 'CLUB',
    thMatches: 'MECIURI (TIT.)',
    thMinutes: 'MINUTE',
    thGoals: 'GOLURI',
    thAssists: 'PASE D.',
    thShots: 'ȘUTURI (POARTĂ)',
    thKeyPasses: 'PASE CHEIE',
    thDribbles: 'DRIBLINGURI',
    thDuels: 'DUELURI',
    thCards: 'CARTONAȘE',
    thRating: 'NOTĂ',
    cardAttackTitle: '⚽ Atac și Finalizare',
    rowGoalsScored: 'Goluri Marcate',
    rowGoalAssists: 'Pase de Gol',
    rowShotsTotalOn: 'Șuturi Totale / Pe Poartă',
    rowShotAccuracy: 'Precizia Șuturilor',
    rowPenaltiesScoredMissed: 'Penalty-uri (Marcate / Ratate)',
    cardPlaymakingTitle: '🎯 Creație, Pase și Dribling',
    rowTotalPasses: 'Pase Totale',
    rowKeyPassesChances: 'Pase Cheie (Ocazii Create)',
    rowDribblesSuccessAtt: 'Driblinguri Reușite / Încercări',
    rowDribbleSuccessRate: '% Reușită Dribling',
    rowFoulsDrawn: 'Faulturi Obținute',
    cardDefenseTitle: '🛡️ Apărare, Dueluri și Disciplină',
    rowTacklesTotal: 'Deposedări',
    rowInterceptions: 'Intercepții',
    rowDuelsWon: 'Dueluri Câștigate',
    rowFoulsCommitted: 'Faulturi Comise',
    rowYellowRedCards: 'Cartonașe Galbene / Roșii',
    transfersTitle: 'Istoric Complet al Transferurilor',
    transfersSub: 'Toate transferurile oficiale și împrumuturile din cariera jucătorului',
    noTransfers: 'Niciun transfer înregistrat pentru acest jucător.',
    fromClub: 'DE LA CLUBUL',
    toClub: 'LA CLUBUL',
    transferDefault: 'Transfer',
    trophiesTitle: 'Trofee și Palmares',
    trophiesSub: 'Toate titlurile de campion, cupele și finalele din carieră',
    noTrophies: 'Niciun trofeu înregistrat pentru acest jucător.',
    championBadge: 'Campion',
    sidelinedTitle: 'Istoric Accidentări și Suspendări',
    sidelinedSub: 'Arhiva cronologică a tuturor accidentărilor și suspendărilor',
    noSidelined: 'Nicio accidentare înregistrată pentru acest jucător.',
    officialAbsence: 'Absență înregistrată oficial',
    fromDate: 'De la:',
    toDate: 'Până la:',
    activeInjury: 'Activă',
    posGK: 'Portar (GK)',
    posDF: 'Fundaș (DF)',
    posMF: 'Mijlocaș (MF)',
    posFW: 'Atacant (FW)',
  },
  ru: {
    home: 'Главная',
    back: '← Назад',
    searchPlaceholder: '🔍 Поиск любого игрока по имени...',
    searchingGlobal: 'Поиск в глобальной базе игроков...',
    noPlayersFound: 'Игроки не найдены по запросу',
    injuredBadge: '🏥 Травмирован / Вне заявки',
    nationality: 'Национальность',
    age: 'Возраст',
    yearsSuffix: 'л.',
    birthPlace: 'Место рождения',
    height: 'Рост',
    weight: 'Вес',
    wonTrophies: 'завоеванных трофеев',
    matchesStarter: 'МАТЧИ (В СТАРТЕ)',
    goalsAssists: 'ГОЛЫ / АССИСТЫ',
    shotsOnTarget: 'УДАРЫ (В СТВОР)',
    keyPasses: 'КЛЮЧЕВЫЕ ПАСЫ',
    penScored: 'Пенальти',
    dribblesSub: 'Дриблинг',
    duelsSub: 'Единоборства',
    tabStats: 'Статистика по турнирам',
    tabTransfers: 'История трансферов',
    tabTrophies: 'Трофеи и награды',
    tabSidelined: 'Травмы и пропуски',
    seasonLabel: 'Сезон:',
    currentSeason: 'Текущий',
    loadingDossier: 'Загрузка полного досье, сезонной статистики, трансферов и трофеев:',
    errorSearchHint: 'Используйте поиск справа вверху, чтобы найти игрока по имени на латинице.',
    seasonStatsTitle: 'Сезонная статистика по лигам и турнирам',
    seasonStatsSub: 'Нажмите на турнир или клуб, чтобы открыть его официальный профиль',
    noStatsForSeason: 'Нет статистики за выбранный сезон. Выберите другой сезон справа вверху (напр. 2024/25).',
    thTournament: 'ТУРНИР',
    thClub: 'КЛУБ',
    thMatches: 'МАТЧИ (СТАРТ)',
    thMinutes: 'МИНУТЫ',
    thGoals: 'ГОЛЫ',
    thAssists: 'АССИСТЫ',
    thShots: 'УДАРЫ (СТВОР)',
    thKeyPasses: 'КЛЮЧ. ПАСЫ',
    thDribbles: 'ДРИБЛИНГ',
    thDuels: 'ДУЭЛИ',
    thCards: 'КАРТОЧКИ',
    thRating: 'РЕЙТИНГ',
    cardAttackTitle: '⚽ Атака и Завершение',
    rowGoalsScored: 'Забитые голы',
    rowGoalAssists: 'Голевые передачи',
    rowShotsTotalOn: 'Всего ударов / В створ',
    rowShotAccuracy: 'Точность ударов',
    rowPenaltiesScoredMissed: 'Пенальти (Забито / Не забито)',
    cardPlaymakingTitle: '🎯 Созидание, Пасы и Дриблинг',
    rowTotalPasses: 'Всего передач',
    rowKeyPassesChances: 'Ключевые пасы (Голевые моменты)',
    rowDribblesSuccessAtt: 'Успешный дриблинг / Попытки',
    rowDribbleSuccessRate: '% Успешного дриблинга',
    rowFoulsDrawn: 'Заработано фолов',
    cardDefenseTitle: '🛡️ Защита, Единоборства и Дисциплина',
    rowTacklesTotal: 'Отборы мяча',
    rowInterceptions: 'Перехваты',
    rowDuelsWon: 'Выигранные единоборства',
    rowFoulsCommitted: 'Совершено фолов',
    rowYellowRedCards: 'Желтые / Красные карточки',
    transfersTitle: 'Полная история трансферов',
    transfersSub: 'Все официальные переходы и аренды в карьере игрока (нажмите на клуб для просмотра профиля)',
    noTransfers: 'Нет зарегистрированных трансферов для этого игрока.',
    fromClub: 'ИЗ КЛУБА',
    toClub: 'В КЛУБ',
    transferDefault: 'Трансфер',
    trophiesTitle: 'Трофеи и титулы',
    trophiesSub: 'Все чемпионские титулы, кубки и финалы в карьере игрока',
    noTrophies: 'Нет зарегистрированных трофеев для этого игрока.',
    championBadge: 'Чемпион',
    sidelinedTitle: 'История травм и дисквалификаций',
    sidelinedSub: 'Хронологический архив всех травм, болезней и дисквалификаций',
    noSidelined: 'Нет зарегистрированных травм для этого игрока.',
    officialAbsence: 'Официально зарегистрированный пропуск',
    fromDate: 'С:',
    toDate: 'По:',
    activeInjury: 'Активна',
    posGK: 'Вратарь (GK)',
    posDF: 'Защитник (DF)',
    posMF: 'Полузащитник (MF)',
    posFW: 'Нападающий (FW)',
  },
};

const COMPARE_DICT: Record<
  Language,
  {
    compareBtn: string;
    closeCompareBtn: string;
    title: string;
    subtitle: string;
    searchSecondPlaceholder: string;
    quickPickLabel: string;
    loadingSecond: string;
    selectPrompt: string;
    radarTitle: string;
    h2hMetricsTitle: string;
    axisGoals90: string;
    axisAssists90: string;
    axisShotAcc: string;
    axisKeyPasses90: string;
    axisDuelsPct: string;
    metricGoals90: string;
    metricRating: string;
    shareLinkCopied: string;
    copyLinkBtn: string;
  }
> = {
  bg: {
    compareBtn: '⚔️ Сравни с друг играч',
    closeCompareBtn: '✕ Затвори сравнението',
    title: '⚔️ Директно сравнение на двама футболисти (Head-to-Head & 5D Радар)',
    subtitle: 'Сравни голове на 90 мин., точни удари, ключови пасове, дрибъли, спечелени дуели и официален рейтинг',
    searchSecondPlaceholder: '🔍 Потърси втори играч за сравнение (напр. Haaland, Mbappé, Saka)...',
    quickPickLabel: 'Бърз избор за сравнение:',
    loadingSecond: 'Зареждане на статистиката на втория играч...',
    selectPrompt: 'Избери втори футболист от търсачката или от бързите бутони горе, за да видиш радара и директното сравнение.',
    radarTitle: '5-Осев Перформанс Радар (Нормализиран на 90 мин.)',
    h2hMetricsTitle: 'Директно сравнение по показатели (Head-to-Head)',
    axisGoals90: 'Голове/90',
    axisAssists90: 'Асист./90',
    axisShotAcc: 'Точни удари %',
    axisKeyPasses90: 'Ключ. пасове/90',
    axisDuelsPct: 'Дуели %',
    metricGoals90: 'Голове на 90 мин.',
    metricRating: 'Официален Рейтинг',
    shareLinkCopied: '✓ Директният линк е копиран!',
    copyLinkBtn: '🔗 Сподели профил',
  },
  en: {
    compareBtn: '⚔️ Compare with another player',
    closeCompareBtn: '✕ Close Comparison',
    title: '⚔️ Player vs Player Head-to-Head & 5D Radar Comparison',
    subtitle: 'Compare Goals per 90m, Shots on Target, Key Passes, Dribbles, Duels Won % and Official Rating',
    searchSecondPlaceholder: '🔍 Search second player to compare (e.g. Haaland, Mbappé, Saka)...',
    quickPickLabel: 'Quick compare presets:',
    loadingSecond: 'Loading second player statistics...',
    selectPrompt: 'Select a second player from the search box or quick presets above to launch the radar comparison.',
    radarTitle: '5-Axis Performance Radar (Normalized per 90m)',
    h2hMetricsTitle: 'Head-to-Head Statistical Breakdown',
    axisGoals90: 'Goals/90',
    axisAssists90: 'Assists/90',
    axisShotAcc: 'Shot Acc %',
    axisKeyPasses90: 'Key Passes/90',
    axisDuelsPct: 'Duels Won %',
    metricGoals90: 'Goals per 90 mins',
    metricRating: 'Official Rating',
    shareLinkCopied: '✓ Direct link copied!',
    copyLinkBtn: '🔗 Share Profile',
  },
  es: {
    compareBtn: '⚔️ Comparar con otro jugador',
    closeCompareBtn: '✕ Cerrar comparación',
    title: '⚔️ Comparación Jugador vs Jugador (Cara a Cara y Radar 5D)',
    subtitle: 'Compara Goles por 90m, Tiros a puerta, Pases clave, Regates, Duelos ganados y Valoración',
    searchSecondPlaceholder: '🔍 Buscar segundo jugador para comparar (ej. Haaland, Mbappé, Saka)...',
    quickPickLabel: 'Selección rápida:',
    loadingSecond: 'Cargando estadísticas del segundo jugador...',
    selectPrompt: 'Selecciona un segundo jugador del buscador o de los botones rápidos para ver el radar.',
    radarTitle: 'Radar de Rendimiento de 5 Ejes (Por 90 min)',
    h2hMetricsTitle: 'Comparativa Directa (Head-to-Head)',
    axisGoals90: 'Goles/90',
    axisAssists90: 'Asist./90',
    axisShotAcc: 'Prec. Tiros %',
    axisKeyPasses90: 'Pases Clave/90',
    axisDuelsPct: 'Duelos %',
    metricGoals90: 'Goles por 90 min',
    metricRating: 'Valoración Oficial',
    shareLinkCopied: '✓ ¡Enlace copiado!',
    copyLinkBtn: '🔗 Compartir',
  },
  de: {
    compareBtn: '⚔️ Mit anderem Spieler vergleichen',
    closeCompareBtn: '✕ Vergleich schließen',
    title: '⚔️ Spieler-Vergleich (Head-to-Head & 5D-Radar)',
    subtitle: 'Vergleiche Tore pro 90 Min., Torschüsse, Schlüsselpässe, Dribblings, Zweikämpfe und Bewertung',
    searchSecondPlaceholder: '🔍 Zweiten Spieler zum Vergleich suchen (z.B. Haaland, Mbappé, Saka)...',
    quickPickLabel: 'Schnellauswahl:',
    loadingSecond: 'Lade Statistiken des zweiten Spielers...',
    selectPrompt: 'Wählen Sie oben einen zweiten Spieler aus, um den Radar- und Direktvergleich zu starten.',
    radarTitle: '5-Achsen Leistungsradar (Pro 90 Min.)',
    h2hMetricsTitle: 'Direkter Statistik-Vergleich (Head-to-Head)',
    axisGoals90: 'Tore/90',
    axisAssists90: 'Vorlagen/90',
    axisShotAcc: 'Schussgen. %',
    axisKeyPasses90: 'Key-Pässe/90',
    axisDuelsPct: 'Zweikämpfe %',
    metricGoals90: 'Tore pro 90 Min.',
    metricRating: 'Offizielle Bewertung',
    shareLinkCopied: '✓ Direktlink kopiert!',
    copyLinkBtn: '🔗 Teilen',
  },
  it: {
    compareBtn: '⚔️ Confronta con altro giocatore',
    closeCompareBtn: '✕ Chiudi confronto',
    title: '⚔️ Confronto Giocatore vs Giocatore (Testa a Testa & Radar 5D)',
    subtitle: 'Confronta Gol per 90m, Tiri in porta, Passaggi chiave, Dribbling, Duelli vinti e Valutazione',
    searchSecondPlaceholder: '🔍 Cerca secondo giocatore da confrontare (es. Haaland, Mbappé, Saka)...',
    quickPickLabel: 'Scelta rapida:',
    loadingSecond: 'Caricamento statistiche secondo giocatore...',
    selectPrompt: 'Seleziona un secondo giocatore dalla ricerca o dai pulsanti rapidi per vedere il radar.',
    radarTitle: 'Radar Prestazioni a 5 Assi (Per 90 min)',
    h2hMetricsTitle: 'Confronto Diretto Statistiche (Head-to-Head)',
    axisGoals90: 'Gol/90',
    axisAssists90: 'Assist/90',
    axisShotAcc: 'Prec. Tiri %',
    axisKeyPasses90: 'Pass. Chiave/90',
    axisDuelsPct: 'Duelli %',
    metricGoals90: 'Gol per 90 min',
    metricRating: 'Valutazione Ufficiale',
    shareLinkCopied: '✓ Link copiato!',
    copyLinkBtn: '🔗 Condividi',
  },
  pt: {
    compareBtn: '⚔️ Comparar com outro jogador',
    closeCompareBtn: '✕ Fechar comparação',
    title: '⚔️ Comparação Jogador vs Jogador (Frente a Frente & Radar 5D)',
    subtitle: 'Compare Gols por 90m, Chutes no gol, Passes decisivos, Dribles, Duelos ganhos e Nota',
    searchSecondPlaceholder: '🔍 Buscar segundo jogador para comparar (ex. Haaland, Mbappé, Saka)...',
    quickPickLabel: 'Escolha rápida:',
    loadingSecond: 'Carregando estatísticas do segundo jogador...',
    selectPrompt: 'Selecione um segundo jogador na busca ou nos botões rápidos para ver o radar.',
    radarTitle: 'Radar de Desempenho de 5 Eixos (Por 90 min)',
    h2hMetricsTitle: 'Comparativo Direto de Estatísticas (Head-to-Head)',
    axisGoals90: 'Gols/90',
    axisAssists90: 'Assist./90',
    axisShotAcc: 'Prec. Chutes %',
    axisKeyPasses90: 'Passes Dec./90',
    axisDuelsPct: 'Duelos %',
    metricGoals90: 'Gols por 90 min',
    metricRating: 'Nota Oficial',
    shareLinkCopied: '✓ Link copiado!',
    copyLinkBtn: '🔗 Compartilhar',
  },
  fr: {
    compareBtn: '⚔️ Comparer avec un autre joueur',
    closeCompareBtn: '✕ Fermer la comparaison',
    title: '⚔️ Comparaison Joueur vs Joueur (Face-à-Face & Radar 5D)',
    subtitle: 'Comparez Buts par 90m, Tirs cadrés, Passes clés, Dribbles, Duels gagnés et Note officielle',
    searchSecondPlaceholder: '🔍 Rechercher un 2e joueur à comparer (ex. Haaland, Mbappé, Saka)...',
    quickPickLabel: 'Sélection rapide :',
    loadingSecond: 'Chargement des statistiques du second joueur...',
    selectPrompt: 'Sélectionnez un second joueur via la recherche ou les boutons rapides pour afficher le radar.',
    radarTitle: 'Radar de Performance à 5 Axes (Par 90 min)',
    h2hMetricsTitle: 'Comparaison Directe (Face-à-Face)',
    axisGoals90: 'Buts/90',
    axisAssists90: 'Passes D./90',
    axisShotAcc: 'Tirs Cadrés %',
    axisKeyPasses90: 'Passes Clés/90',
    axisDuelsPct: 'Duels %',
    metricGoals90: 'Buts par 90 min',
    metricRating: 'Note Officielle',
    shareLinkCopied: '✓ Lien copié !',
    copyLinkBtn: '🔗 Partager',
  },
  tr: {
    compareBtn: '⚔️ Başka oyuncuyla karşılaştır',
    closeCompareBtn: '✕ Karşılaştırmayı kapat',
    title: '⚔️ Oyuncu vs Oyuncu Karşılaştırması (Baş Başa & 5D Radar)',
    subtitle: '90 dk başına Gol, İsabetli Şut, Kilit Pas, Çalım, Kazanılan İkili Mücadele ve Reyting karşılaştırın',
    searchSecondPlaceholder: '🔍 Karşılaştırmak için ikinci oyuncuyu arayın (örn. Haaland, Mbappé, Saka)...',
    quickPickLabel: 'Hızlı seçim:',
    loadingSecond: 'İkinci oyuncunun istatistikleri yükleniyor...',
    selectPrompt: 'Radar karşılaştırmasını başlatmak için yukarıdan ikinci bir oyuncu seçin.',
    radarTitle: '5 Eksenli Performans Radarı (90 dk başına)',
    h2hMetricsTitle: 'Baş Başa İstatistik Karşılaştırması',
    axisGoals90: 'Gol/90',
    axisAssists90: 'Asist/90',
    axisShotAcc: 'Şut İsab. %',
    axisKeyPasses90: 'Kilit Pas/90',
    axisDuelsPct: 'İkili Müc. %',
    metricGoals90: '90 dk başına Gol',
    metricRating: 'Resmi Reyting',
    shareLinkCopied: '✓ Bağlantı kopyalandı!',
    copyLinkBtn: '🔗 Paylaş',
  },
  pl: {
    compareBtn: '⚔️ Porównaj z innym piłkarzem',
    closeCompareBtn: '✕ Zamknij porównanie',
    title: '⚔️ Porównanie Piłkarzy (Head-to-Head i Radar 5D)',
    subtitle: 'Porównaj Gole na 90 min, Celne strzały, Kluczowe podania, Dryblingi, Pojedynki i Ocenę',
    searchSecondPlaceholder: '🔍 Szukaj drugiego piłkarza do porównania (np. Haaland, Mbappé, Saka)...',
    quickPickLabel: 'Szybki wybór:',
    loadingSecond: 'Ładowanie statystyk drugiego piłkarza...',
    selectPrompt: 'Wybierz drugiego zawodnika z wyszukiwarki lub szybkich przycisków, aby zobaczyć radar.',
    radarTitle: '5-Osiowy Radar Wydajności (Na 90 min)',
    h2hMetricsTitle: 'Bezpośrednie Porównanie Statystyk (Head-to-Head)',
    axisGoals90: 'Gole/90',
    axisAssists90: 'Asysty/90',
    axisShotAcc: 'Celność %',
    axisKeyPasses90: 'Klucz. pod./90',
    axisDuelsPct: 'Pojedynki %',
    metricGoals90: 'Gole na 90 min',
    metricRating: 'Oficjalna Ocena',
    shareLinkCopied: '✓ Link skopiowany!',
    copyLinkBtn: '🔗 Udostępnij',
  },
  el: {
    compareBtn: '⚔️ Σύγκριση με άλλον παίκτη',
    closeCompareBtn: '✕ Κλείσιμο σύγκρισης',
    title: '⚔️ Σύγκριση Παικτών (Head-to-Head & Ραντάρ 5D)',
    subtitle: 'Συγκρίνετε Γκολ ανά 90λ., Σουτ στην εστία, Πάσες-κλειδιά, Ντρίμπλες, Μονομαχίες και Βαθμολογία',
    searchSecondPlaceholder: '🔍 Αναζήτηση 2ου παίκτη για σύγκριση (π.χ. Haaland, Mbappé, Saka)...',
    quickPickLabel: 'Γρήγορη επιλογή:',
    loadingSecond: 'Φόρτωση στατιστικών δεύτερου παίκτη...',
    selectPrompt: 'Επιλέξτε δεύτερο παίκτη από την αναζήτηση ή τα κουμπιά γρήγορης επιλογής για να δείτε το ραντάρ.',
    radarTitle: 'Ραντάρ Απόδοσης 5 Αξόνων (Ανά 90 λεπτά)',
    h2hMetricsTitle: 'Άμεση Σύγκριση Στατιστικών (Head-to-Head)',
    axisGoals90: 'Γκολ/90',
    axisAssists90: 'Ασίστ/90',
    axisShotAcc: 'Ευστοχία %',
    axisKeyPasses90: 'Πάσες-Κλ./90',
    axisDuelsPct: 'Μονομαχίες %',
    metricGoals90: 'Γκολ ανά 90 λεπτά',
    metricRating: 'Επίσημη Βαθμολογία',
    shareLinkCopied: '✓ Ο σύνδεσμος αντιγράφηκε!',
    copyLinkBtn: '🔗 Κοινοποίηση',
  },
  ro: {
    compareBtn: '⚔️ Compară cu alt jucător',
    closeCompareBtn: '✕ Închide comparația',
    title: '⚔️ Comparație Jucător vs Jucător (Head-to-Head & Radar 5D)',
    subtitle: 'Compară Goluri per 90m, Șuturi pe poartă, Pase cheie, Driblinguri, Dueluri câștigate și Rating',
    searchSecondPlaceholder: '🔍 Caută al doilea jucător pentru comparație (ex. Haaland, Mbappé, Saka)...',
    quickPickLabel: 'Selecție rapidă:',
    loadingSecond: 'Se încarcă statisticile celui de-al doilea jucător...',
    selectPrompt: 'Selectează un al doilea jucător din căutare sau din butoanele rapide pentru a vedea radarul.',
    radarTitle: 'Radar de Performanță pe 5 Axe (Per 90 min)',
    h2hMetricsTitle: 'Comparație Directă pe Indicatori (Head-to-Head)',
    axisGoals90: 'Goluri/90',
    axisAssists90: 'Pase G./90',
    axisShotAcc: 'Prec. Șut %',
    axisKeyPasses90: 'Pase Cheie/90',
    axisDuelsPct: 'Dueluri %',
    metricGoals90: 'Goluri per 90 min',
    metricRating: 'Rating Oficial',
    shareLinkCopied: '✓ Link copiat!',
    copyLinkBtn: '🔗 Distribuie',
  },
  ru: {
    compareBtn: '⚔️ Сравнить с другим игроком',
    closeCompareBtn: '✕ Закрыть сравнение',
    title: '⚔️ Сравнение двух футболистов (Head-to-Head и 5D Радар)',
    subtitle: 'Сравните голы за 90 мин., удары в створ, ключевые пасы, дриблинг, единоборства и рейтинг',
    searchSecondPlaceholder: '🔍 Найти второго игрока для сравнения (напр. Haaland, Mbappé, Saka)...',
    quickPickLabel: 'Быстрый выбор:',
    loadingSecond: 'Загрузка статистики второго игрока...',
    selectPrompt: 'Выберите второго футболиста через поиск или быстрые кнопки выше для построения радара.',
    radarTitle: '5-осевой радар эффективности (На 90 мин.)',
    h2hMetricsTitle: 'Прямое сравнение показателей (Head-to-Head)',
    axisGoals90: 'Голы/90',
    axisAssists90: 'Ассисты/90',
    axisShotAcc: 'Точн. ударов %',
    axisKeyPasses90: 'Ключ. пасы/90',
    axisDuelsPct: 'Дуэли %',
    metricGoals90: 'Голы на 90 мин.',
    metricRating: 'Официальный рейтинг',
    shareLinkCopied: '✓ Ссылка скопирована!',
    copyLinkBtn: '🔗 Поделиться',
  },
};

const QUICK_COMPARE_PRESETS: Array<{ id: number; name: string; club: string }> = [
  { id: 1100, name: 'Erling Haaland', club: 'Manchester City' },
  { id: 278, name: 'Kylian Mbappé', club: 'Real Madrid' },
  { id: 306, name: 'Mohamed Salah', club: 'Liverpool' },
  { id: 1460, name: 'Bukayo Saka', club: 'Arsenal' },
  { id: 152982, name: 'Cole Palmer', club: 'Chelsea' },
  { id: 2117, name: 'Kiril Despodov', club: 'PAOK' },
];

function formatDateByLang(dateStr: string, lang: Language): string {
  if (!dateStr) return '—';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  const d = String(parsed.getDate()).padStart(2, '0');
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const y = parsed.getFullYear();
  return lang === 'bg' ? `${d}.${m}.${y} г.` : `${d}.${m}.${y}`;
}

function formatHeight(val?: string | null): string {
  if (!val) return '';
  const trimmed = String(val).trim();
  return /^\d+$/.test(trimmed) ? `${trimmed} cm` : trimmed;
}

function formatWeight(val?: string | null): string {
  if (!val) return '';
  const trimmed = String(val).trim();
  return /^\d+$/.test(trimmed) ? `${trimmed} kg` : trimmed;
}

export const PlayerDetailPage: React.FC<PlayerDetailPageProps> = ({
  language = 'bg',
  target,
  onBack,
  onOpenLeague,
}) => {
  const pt = PLAYER_DICT[language] || PLAYER_DICT.en;
  const ct = COMPARE_DICT[language] || COMPARE_DICT.en;
  const [intel, setIntel] = useState<PlayerIntelResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<SubTab>('stats');
  const [selectedSeason, setSelectedSeason] = useState<string>('auto');

  // Inline global player search state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<PlayerSearchHit[]>([]);
  const [searching, setSearching] = useState<boolean>(false);
  const [searchDropdownOpen, setSearchDropdownOpen] = useState<boolean>(false);

  // Player vs Player Head-to-Head Comparison State
  const [isCompareOpen, setIsCompareOpen] = useState<boolean>(false);
  const [compareQuery, setCompareQuery] = useState<string>('');
  const [compareResults, setCompareResults] = useState<PlayerSearchHit[]>([]);
  const [compareSearching, setCompareSearching] = useState<boolean>(false);
  const [compareIntel, setCompareIntel] = useState<PlayerIntelResponse | null>(null);
  const [compareLoading, setCompareLoading] = useState<boolean>(false);
  const [copiedShareLink, setCopiedShareLink] = useState<boolean>(false);

  const loadComparisonPlayer = async (secondPlayerId?: number, secondPlayerName?: string) => {
    setCompareLoading(true);
    try {
      const params = new URLSearchParams();
      if (secondPlayerId) params.set('playerId', String(secondPlayerId));
      if (secondPlayerName) params.set('name', secondPlayerName);
      if (selectedSeason !== 'auto') params.set('season', selectedSeason);
      const res = await fetch(`/api/football/player-intel?${params.toString()}`);
      if (res.ok) {
        const data: PlayerIntelResponse = await res.json();
        if (data?.player) {
          setCompareIntel(data);
        }
      }
    } catch {
      // ignore error
    } finally {
      setCompareLoading(false);
    }
  };

  // Debounced search for second player in Comparison mode
  useEffect(() => {
    const q = compareQuery.trim();
    if (q.length < 3) {
      setCompareResults([]);
      setCompareSearching(false);
      return;
    }
    let cancelled = false;
    setCompareSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/football/player-search?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        if (!cancelled) {
          setCompareResults(Array.isArray(data?.players) ? data.players : []);
        }
      } catch {
        if (!cancelled) setCompareResults([]);
      } finally {
        if (!cancelled) setCompareSearching(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [compareQuery]);

  const translatePosition = (pos: string): string => {
    const p = pos.toLowerCase();
    if (p.includes('goal') || p === 'gk') return pt.posGK;
    if (p.includes('def') || p === 'df') return pt.posDF;
    if (p.includes('mid') || p === 'mf') return pt.posMF;
    if (p.includes('att') || p.includes('forw') || p === 'fw') return pt.posFW;
    return pos;
  };

  useEffect(() => {
    let cancelled = false;
    const fetchPlayerIntel = async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const params = new URLSearchParams();
        if (target.playerId) params.set('playerId', String(target.playerId));
        if (target.playerName) params.set('name', target.playerName);
        if (target.teamId) params.set('teamId', String(target.teamId));
        if (target.leagueId) params.set('leagueId', String(target.leagueId));
        if (selectedSeason !== 'auto') params.set('season', selectedSeason);

        const res = await fetch(`/api/football/player-intel?${params.toString()}`);
        if (!res.ok) {
          const errJson = await res.json().catch(() => ({}));
          throw new Error(errJson.error || 'Failed to load player profile');
        }
        const data: PlayerIntelResponse = await res.json();
        if (!cancelled) {
          setIntel(data);
        }
      } catch (err: any) {
        if (!cancelled) {
          setErrorMsg(err?.message || 'Error loading player data.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchPlayerIntel();
    return () => {
      cancelled = true;
    };
  }, [target.playerId, target.playerName, target.teamId, target.leagueId, selectedSeason]);

  // Debounced global player search
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 3) {
      setSearchResults([]);
      setSearching(false);
      return;
    }
    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/football/player-search?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        if (!cancelled) {
          setSearchResults(Array.isArray(data?.players) ? data.players : []);
        }
      } catch {
        if (!cancelled) setSearchResults([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 320);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  const player = intel?.player;
  const totals = intel?.totals || intel?.summary || null;
  const statistics = intel?.statistics || intel?.competitions || [];
  const transfers = intel?.transfers || [];
  const trophies = intel?.trophies || [];
  const sidelined = intel?.sidelined || [];

  const displayName = player?.name || target.playerName;
  const displayFullName =
    player?.firstname && player?.lastname
      ? `${player.firstname} ${player.lastname}`
      : displayName;
  const displayPhoto = player?.photo || target.playerPhoto || '';
  const displayPosition = player?.position || target.position || '';
  const displayNumber = player?.number ?? target.number ?? null;
  const currentTeamId =
    player?.currentTeam?.id || intel?.primaryTeam?.id || target.teamId || null;
  const currentTeamName =
    player?.currentTeam?.name || intel?.primaryTeam?.name || target.teamName || '';
  const currentTeamLogo =
    player?.currentTeam?.logo || intel?.primaryTeam?.logo || target.teamLogo || '';

  const displayHeight = formatHeight(player?.height);
  const displayWeight = formatWeight(player?.weight);

  const wonTrophiesCount = trophies.filter(
    (t) => t.place.toLowerCase().includes('winner') || t.place.includes('1')
  ).length;

  // Upgrade URL to canonical /player/:id and update document.title once player intel loads
  useEffect(() => {
    if (player?.id) {
      const canonicalPath = `/player/${player.id}`;
      if (window.location.pathname !== canonicalPath) {
        window.history.replaceState({}, '', canonicalPath);
      }
    }
    if (displayFullName && !displayFullName.startsWith('Player #')) {
      document.title = `${displayFullName} — ${pt.tabStats} | Oddspira`;
    }
  }, [player?.id, displayFullName, pt.tabStats]);

  return (
    <div
      style={{
        maxWidth: '1400px',
        margin: '0 auto',
        padding: '12px 0 64px',
      }}
    >
      {/* Top Breadcrumb + Inline Global Player Search + Back button */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '20px',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '13px',
            color: '#8f9cae',
            flexWrap: 'wrap',
          }}
        >
          <span
            onClick={onBack}
            style={{
              cursor: 'pointer',
              color: '#cbd5e1',
            }}
          >
            {pt.home}
          </span>
          {currentTeamName && (
            <>
              <span>›</span>
              <span
                onClick={(e) =>
                  openTeamProfile(
                    {
                      teamId: currentTeamId || undefined,
                      teamName: currentTeamName,
                      teamLogo: currentTeamLogo || undefined,
                      leagueId: target.leagueId,
                      leagueName: target.leagueName,
                    },
                    e
                  )
                }
                style={{
                  cursor: 'pointer',
                  color: '#cbd5e1',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontWeight: 600,
                }}
              >
                {currentTeamLogo && (
                  <img
                    src={currentTeamLogo}
                    alt=""
                    style={{ width: '16px', height: '16px', objectFit: 'contain' }}
                  />
                )}
                {currentTeamName}
              </span>
            </>
          )}
          <span>›</span>
          <span style={{ color: '#ffffff', fontWeight: 800 }}>{displayName}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {/* Inline Global Player Search */}
          <div style={{ position: 'relative', minWidth: '280px' }}>
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchDropdownOpen(true)}
              onBlur={() => setTimeout(() => setSearchDropdownOpen(false), 200)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchDropdownOpen(true);
              }}
              placeholder={pt.searchPlaceholder}
              style={{
                width: '100%',
                background: '#0b111a',
                border: '1px solid #182434',
                borderRadius: '10px',
                padding: '8px 13px',
                color: '#f7f8fb',
                fontSize: '12px',
                outline: 'none',
              }}
            />
            {searchDropdownOpen && searchQuery.trim().length >= 3 && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  right: 0,
                  left: 0,
                  background: '#0b131e',
                  border: '1px solid #1f3147',
                  borderRadius: '12px',
                  boxShadow: '0 16px 40px rgba(0,0,0,0.75)',
                  zIndex: 60,
                  maxHeight: '340px',
                  overflowY: 'auto',
                  padding: '6px',
                }}
              >
                {searching ? (
                  <div
                    style={{
                      padding: '12px',
                      fontSize: '12px',
                      color: '#8f9cae',
                      textAlign: 'center',
                    }}
                  >
                    {pt.searchingGlobal}
                  </div>
                ) : searchResults.length === 0 ? (
                  <div
                    style={{
                      padding: '12px',
                      fontSize: '12px',
                      color: '#8f9cae',
                      textAlign: 'center',
                    }}
                  >
                    {pt.noPlayersFound} „{searchQuery}“ (Saka, Haaland, Despodov)
                  </div>
                ) : (
                  searchResults.map((hit) => (
                    <div
                      key={hit.id}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setSearchDropdownOpen(false);
                        setSearchQuery('');
                        openPlayerProfile({
                          playerId: hit.id,
                          playerName: hit.name,
                          playerPhoto: hit.photo,
                          position: hit.position,
                          number: hit.number,
                        });
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                      }}
                      onMouseEnter={(e) =>
                        (e.currentTarget.style.background = 'rgba(255,255,255,0.06)')
                      }
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                    >
                      {hit.photo ? (
                        <img
                          src={hit.photo}
                          alt={hit.name}
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            objectFit: 'cover',
                            background: '#111c2a',
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            background: '#111c2a',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '12px',
                            fontWeight: 700,
                          }}
                        >
                          ⚽
                        </div>
                      )}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: '13px',
                            fontWeight: 700,
                            color: '#ffffff',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {hit.name}
                          {hit.number ? (
                            <span
                              style={{
                                marginLeft: '6px',
                                fontSize: '11px',
                                color: '#43f08a',
                                fontFamily: 'monospace',
                              }}
                            >
                              #{hit.number}
                            </span>
                          ) : null}
                        </div>
                        <div style={{ fontSize: '11px', color: '#8f9cae' }}>
                          {[
                            hit.position ? translatePosition(hit.position) : '',
                            hit.nationality,
                            hit.age ? `${hit.age} ${pt.yearsSuffix}` : '',
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          <button
            onClick={() => {
              const nextState = !isCompareOpen;
              setIsCompareOpen(nextState);
              if (nextState && !compareIntel) {
                const defaultPreset =
                  QUICK_COMPARE_PRESETS.find(
                    (p) =>
                      p.id !== (player?.id || target.playerId) &&
                      !displayName.toLowerCase().includes(p.name.split(' ')[1].toLowerCase())
                  ) || QUICK_COMPARE_PRESETS[0];
                loadComparisonPlayer(defaultPreset.id, defaultPreset.name);
              }
            }}
            style={{
              background: isCompareOpen
                ? 'rgba(56,189,248,0.18)'
                : 'linear-gradient(135deg, rgba(67,240,138,0.16) 0%, rgba(56,189,248,0.16) 100%)',
              border: `1px solid ${isCompareOpen ? '#38bdf8' : '#43f08a'}`,
              borderRadius: '10px',
              padding: '8px 14px',
              color: isCompareOpen ? '#38bdf8' : '#43f08a',
              fontSize: '12px',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            {isCompareOpen ? ct.closeCompareBtn : ct.compareBtn}
          </button>

          <button
            onClick={() => {
              const pid = player?.id || target.playerId;
              const shareUrl = `${window.location.origin}/player/${
                pid ? pid : encodeURIComponent(displayName)
              }`;
              if (window.location.pathname !== `/player/${pid || encodeURIComponent(displayName)}`) {
                window.history.replaceState({}, '', `/player/${pid || encodeURIComponent(displayName)}`);
              }
              navigator.clipboard?.writeText(shareUrl).catch(() => {});
              setCopiedShareLink(true);
              setTimeout(() => setCopiedShareLink(false), 2500);
            }}
            style={{
              background: '#0b111a',
              border: '1px solid #182434',
              borderRadius: '10px',
              padding: '8px 12px',
              color: copiedShareLink ? '#43f08a' : '#cbd5e1',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {copiedShareLink ? ct.shareLinkCopied : ct.copyLinkBtn}
          </button>

          <button
            onClick={onBack}
            style={{
              background: '#0b111a',
              border: '1px solid #182434',
              borderRadius: '10px',
              padding: '8px 14px',
              color: '#cbd5e1',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            {pt.back}
          </button>
        </div>
      </div>

      {/* Hero Bio Card */}
      <div
        style={{
          background:
            'linear-gradient(135deg, #0b131e 0%, #0d1b2a 60%, rgba(67,240,138,0.08) 100%)',
          border: '1px solid #182434',
          borderRadius: '18px',
          padding: '28px',
          marginBottom: '22px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '24px',
          boxShadow: '0 14px 36px rgba(0,0,0,0.45)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '22px', flexWrap: 'wrap' }}>
          {/* Player Portrait with Jersey Badge */}
          <div style={{ position: 'relative' }}>
            <div
              style={{
                width: '104px',
                height: '104px',
                borderRadius: '50%',
                background: '#111c2a',
                border: '2px solid #43f08a',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
              }}
            >
              {displayPhoto ? (
                <img
                  src={displayPhoto}
                  alt={displayName}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <span style={{ fontSize: '36px', fontWeight: 800, color: '#43f08a' }}>
                  {displayName.slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
            {displayNumber !== null && displayNumber !== undefined && (
              <div
                style={{
                  position: 'absolute',
                  bottom: '-4px',
                  right: '-4px',
                  background: '#43f08a',
                  color: '#04130b',
                  fontFamily: 'monospace',
                  fontSize: '13px',
                  fontWeight: 900,
                  padding: '2px 8px',
                  borderRadius: '999px',
                  border: '2px solid #0b131e',
                }}
              >
                #{displayNumber}
              </div>
            )}
          </div>

          {/* Bio Details */}
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                flexWrap: 'wrap',
                marginBottom: '8px',
              }}
            >
              <h1
                style={{
                  fontSize: '28px',
                  fontWeight: 800,
                  color: '#ffffff',
                  margin: 0,
                  letterSpacing: '-0.02em',
                }}
              >
                {displayFullName}
              </h1>

              {displayPosition && (
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    color: '#38bdf8',
                    background: 'rgba(56,189,248,0.14)',
                    border: '1px solid rgba(56,189,248,0.35)',
                    padding: '3px 10px',
                    borderRadius: '6px',
                  }}
                >
                  {translatePosition(displayPosition)}
                </span>
              )}

              {totals?.avgRating && (
                <span
                  style={{
                    fontSize: '12px',
                    fontFamily: 'monospace',
                    fontWeight: 900,
                    color: '#04130b',
                    background:
                      Number(totals.avgRating) >= 7.2
                        ? '#43f08a'
                        : Number(totals.avgRating) >= 6.8
                        ? '#f59e0b'
                        : '#94A3B8',
                    padding: '3px 9px',
                    borderRadius: '6px',
                  }}
                >
                  ★ {Number(totals.avgRating).toFixed(2)}
                </span>
              )}

              {player?.injured && (
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    color: '#f87171',
                    background: 'rgba(239,68,68,0.15)',
                    border: '1px solid rgba(239,68,68,0.35)',
                    padding: '3px 9px',
                    borderRadius: '6px',
                  }}
                >
                  {pt.injuredBadge}
                </span>
              )}
            </div>

            {/* First Row of Bio Pills: Current Club, Nationality, Age, Birthdate */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                flexWrap: 'wrap',
                fontSize: '13px',
                color: '#cbd5e1',
                marginBottom: '8px',
              }}
            >
              {currentTeamName && (
                <span
                  onClick={(e) =>
                    openTeamProfile(
                      {
                        teamId: currentTeamId || undefined,
                        teamName: currentTeamName,
                        teamLogo: currentTeamLogo || undefined,
                      },
                      e
                    )
                  }
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: 'rgba(255,255,255,0.06)',
                    padding: '4px 10px',
                    borderRadius: '8px',
                    border: '1px solid #1e2f44',
                    cursor: 'pointer',
                    fontWeight: 700,
                    color: '#ffffff',
                  }}
                >
                  {currentTeamLogo && (
                    <img
                      src={currentTeamLogo}
                      alt=""
                      style={{ width: '16px', height: '16px', objectFit: 'contain' }}
                    />
                  )}
                  {currentTeamName}
                </span>
              )}

              {player?.nationality && (
                <span
                  style={{
                    background: 'rgba(255,255,255,0.04)',
                    padding: '4px 10px',
                    borderRadius: '8px',
                    border: '1px solid #1a2738',
                  }}
                >
                  🌍 {pt.nationality}:{' '}
                  <strong style={{ color: '#ffffff' }}>{player.nationality}</strong>
                </span>
              )}

              {player?.age && (
                <span
                  style={{
                    background: 'rgba(255,255,255,0.04)',
                    padding: '4px 10px',
                    borderRadius: '8px',
                    border: '1px solid #1a2738',
                  }}
                >
                  🎂 {pt.age}: <strong style={{ color: '#ffffff' }}>{player.age} {pt.yearsSuffix}</strong>
                  {player.birthDate ? ` (${formatDateByLang(player.birthDate, language)})` : ''}
                </span>
              )}
            </div>

            {/* Second Row of Bio Pills: Birthplace, Height, Weight, Career Trophies */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                flexWrap: 'wrap',
                fontSize: '12px',
                color: '#cbd5e1',
              }}
            >
              {(player?.birthPlace || player?.birthCountry) && (
                <span
                  style={{
                    background: 'rgba(255,255,255,0.04)',
                    padding: '4px 10px',
                    borderRadius: '8px',
                    border: '1px solid #1a2738',
                  }}
                >
                  📍 {pt.birthPlace}:{' '}
                  <strong style={{ color: '#ffffff' }}>
                    {[player.birthPlace, player.birthCountry].filter(Boolean).join(', ')}
                  </strong>
                </span>
              )}

              {displayHeight && (
                <span
                  style={{
                    background: 'rgba(255,255,255,0.04)',
                    padding: '4px 10px',
                    borderRadius: '8px',
                    border: '1px solid #1a2738',
                  }}
                >
                  📏 {pt.height}: <strong style={{ color: '#ffffff' }}>{displayHeight}</strong>
                </span>
              )}

              {displayWeight && (
                <span
                  style={{
                    background: 'rgba(255,255,255,0.04)',
                    padding: '4px 10px',
                    borderRadius: '8px',
                    border: '1px solid #1a2738',
                  }}
                >
                  ⚖️ {pt.weight}: <strong style={{ color: '#ffffff' }}>{displayWeight}</strong>
                </span>
              )}

              {wonTrophiesCount > 0 && (
                <span
                  onClick={() => setActiveTab('trophies')}
                  style={{
                    background: 'rgba(245,158,11,0.14)',
                    padding: '4px 10px',
                    borderRadius: '8px',
                    border: '1px solid rgba(245,158,11,0.4)',
                    color: '#fbbf24',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  🏆 {wonTrophiesCount} {pt.wonTrophies}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right KPI Quick Stats Summary — Smart 6-Card Executive View (Zero-Hiding + Per 90') */}
        {totals && (() => {
          const mins = totals.minutes || 0;
          const per90Factor = mins >= 45 ? 90 / mins : 0;
          const gaTotal = (totals.goals || 0) + (totals.assists || 0);
          const gaPer90 = per90Factor > 0 && gaTotal > 0 ? (gaTotal * per90Factor).toFixed(2) : null;
          const shotsOff = Math.max(0, (totals.shotsTotal || 0) - (totals.shotsOn || 0));
          const shotAcc =
            totals.shotsTotal > 0 && totals.shotsOn > 0
              ? Math.round((totals.shotsOn / totals.shotsTotal) * 100)
              : null;
          const starterPct =
            totals.appearances > 0
              ? Math.round(((totals.lineups || 0) / totals.appearances) * 100)
              : 0;
          const defActions =
            (totals.tacklesTotal || 0) + (totals.interceptions || 0) + (totals.blocks || 0);
          const duelPct =
            totals.duelsTotal > 0 && totals.duelsWon > 0
              ? Math.round((totals.duelsWon / totals.duelsTotal) * 100)
              : null;
          const isGK =
            String(player?.position || '').toLowerCase().includes('goal') ||
            (totals.saves || 0) > 0;

          return (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(136px, 1fr))',
                gap: '10px',
                flex: '1 1 440px',
              }}
            >
              {/* 1. Мачове, Титуляр % & Минути */}
              <div
                style={{
                  background: '#080e16',
                  border: '1px solid #182434',
                  borderRadius: '12px',
                  padding: '12px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ fontSize: '10px', color: '#8f9cae', marginBottom: '4px', fontWeight: 700 }}>
                  {pt.matchesStarter}
                </div>
                <div
                  style={{
                    fontSize: '20px',
                    fontWeight: 900,
                    fontFamily: 'monospace',
                    color: '#ffffff',
                  }}
                >
                  {totals.appearances}{' '}
                  <span style={{ fontSize: '13px', color: '#8f9cae' }}>({totals.lineups})</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '11px',
                    color: '#38bdf8',
                    marginTop: '4px',
                    fontWeight: 600,
                  }}
                >
                  <span>{totals.minutes.toLocaleString()}'</span>
                  {starterPct > 0 && (
                    <span style={{ color: '#43f08a', fontSize: '10px' }}>
                      {starterPct}% {language === 'bg' ? 'тит.' : 'start'}
                    </span>
                  )}
                </div>
              </div>

              {/* 2. Голове & Асистенции (скрива Дузпи: 0!) */}
              {(totals.goals > 0 || totals.assists > 0 || !isGK) && (
                <div
                  style={{
                    background: '#080e16',
                    border: '1px solid #182434',
                    borderRadius: '12px',
                    padding: '12px 14px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ fontSize: '10px', color: '#8f9cae', marginBottom: '4px', fontWeight: 700 }}>
                    {pt.goalsAssists}
                  </div>
                  <div
                    style={{
                      fontSize: '20px',
                      fontWeight: 900,
                      fontFamily: 'monospace',
                      color: '#43f08a',
                    }}
                  >
                    {totals.goals} <span style={{ color: '#8f9cae', fontSize: '14px' }}>/</span>{' '}
                    <span style={{ color: '#38bdf8' }}>{totals.assists}</span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '11px',
                      color: '#8f9cae',
                      marginTop: '4px',
                    }}
                  >
                    {totals.penaltiesScored > 0 ? (
                      <span style={{ color: '#fbbf24', fontWeight: 600 }}>
                        {pt.penScored}: {totals.penaltiesScored}
                      </span>
                    ) : gaPer90 ? (
                      <span style={{ color: '#43f08a', fontWeight: 600 }}>
                        {gaPer90} G+A / 90'
                      </span>
                    ) : (
                      <span>
                        {language === 'bg' ? 'Общо G+A:' : 'Total G+A:'} {gaTotal}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* 3. Удари (Точни / Неточни / Точност %) */}
              {totals.shotsTotal > 0 && (
                <div
                  style={{
                    background: '#080e16',
                    border: '1px solid #182434',
                    borderRadius: '12px',
                    padding: '12px 14px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ fontSize: '10px', color: '#8f9cae', marginBottom: '4px', fontWeight: 700 }}>
                    {pt.shotsOnTarget}
                  </div>
                  <div
                    style={{
                      fontSize: '20px',
                      fontWeight: 900,
                      fontFamily: 'monospace',
                      color: '#ffffff',
                    }}
                  >
                    {totals.shotsTotal}{' '}
                    <span style={{ fontSize: '13px', color: '#43f08a' }}>
                      ({totals.shotsOn})
                    </span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '11px',
                      color: '#8f9cae',
                      marginTop: '4px',
                    }}
                  >
                    {shotAcc !== null ? (
                      <span style={{ color: '#43f08a', fontWeight: 600 }}>
                        🎯 {shotAcc}% {language === 'bg' ? 'точност' : 'acc.'}
                      </span>
                    ) : null}
                    {shotsOff > 0 && (
                      <span>
                        {language === 'bg' ? 'Неточни:' : 'Off:'} {shotsOff}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* 4. Пасове, Ключови пасове & Точност % */}
              {(totals.passesTotal > 0 || totals.passesKey > 0) && (
                <div
                  style={{
                    background: '#080e16',
                    border: '1px solid #182434',
                    borderRadius: '12px',
                    padding: '12px 14px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ fontSize: '10px', color: '#8f9cae', marginBottom: '4px', fontWeight: 700 }}>
                    {language === 'bg' ? 'Пасове (Ключови)' : 'Passes (Key)'}
                  </div>
                  <div
                    style={{
                      fontSize: '20px',
                      fontWeight: 900,
                      fontFamily: 'monospace',
                      color: '#38bdf8',
                    }}
                  >
                    {totals.passesTotal > 0 ? totals.passesTotal.toLocaleString() : totals.passesKey}
                    {totals.passesTotal > 0 && totals.passesKey > 0 && (
                      <span style={{ fontSize: '13px', color: '#fbbf24', marginLeft: '5px' }}>
                        ({totals.passesKey} 🔑)
                      </span>
                    )}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '11px',
                      color: '#8f9cae',
                      marginTop: '4px',
                    }}
                  >
                    {totals.passesAccuracy ? (
                      <span style={{ color: '#38bdf8', fontWeight: 600 }}>
                        {totals.passesAccuracy}% {language === 'bg' ? 'точност' : 'acc.'}
                      </span>
                    ) : totals.dribblesAttempts > 0 ? (
                      <span>
                        {pt.dribblesSub}: {totals.dribblesSuccess}/{totals.dribblesAttempts}
                      </span>
                    ) : (
                      <span>
                        {per90Factor > 0 && totals.passesTotal > 0
                          ? `${(totals.passesTotal * per90Factor).toFixed(1)} / 90'`
                          : ''}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* 5. Защита & Единоборства */}
              {(defActions > 0 || totals.duelsTotal > 0) && (
                <div
                  style={{
                    background: '#080e16',
                    border: '1px solid #182434',
                    borderRadius: '12px',
                    padding: '12px 14px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ fontSize: '10px', color: '#8f9cae', marginBottom: '4px', fontWeight: 700 }}>
                    {language === 'bg' ? 'Защита & Единоборства' : 'Defense & Duels'}
                  </div>
                  <div
                    style={{
                      fontSize: '20px',
                      fontWeight: 900,
                      fontFamily: 'monospace',
                      color: '#fbbf24',
                    }}
                  >
                    {defActions > 0 ? (
                      <>
                        {defActions}{' '}
                        <span style={{ fontSize: '11px', color: '#8f9cae', fontWeight: 600 }}>
                          ({totals.tacklesTotal}T/{totals.interceptions}I
                          {totals.blocks ? `/${totals.blocks}B` : ''})
                        </span>
                      </>
                    ) : (
                      `${totals.duelsWon}/${totals.duelsTotal}`
                    )}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '11px',
                      color: '#8f9cae',
                      marginTop: '4px',
                    }}
                  >
                    {totals.duelsTotal > 0 && (
                      <span>
                        {pt.duelsSub}: {totals.duelsWon}/{totals.duelsTotal}
                        {duelPct !== null ? ` (${duelPct}%)` : ''}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* 6. Вратарски Спасявания ИЛИ Фалове & Картони */}
              {isGK && (totals.saves > 0 || totals.conceded > 0) ? (
                <div
                  style={{
                    background: '#080e16',
                    border: '1px solid #182434',
                    borderRadius: '12px',
                    padding: '12px 14px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ fontSize: '10px', color: '#8f9cae', marginBottom: '4px', fontWeight: 700 }}>
                    {language === 'bg' ? 'Спасявания (Допуснати)' : 'GK Saves (Conceded)'}
                  </div>
                  <div
                    style={{
                      fontSize: '20px',
                      fontWeight: 900,
                      fontFamily: 'monospace',
                      color: '#43f08a',
                    }}
                  >
                    🧤 {totals.saves}{' '}
                    {totals.conceded > 0 && (
                      <span style={{ fontSize: '13px', color: '#f87171' }}>
                        (-{totals.conceded})
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '11px', color: '#8f9cae', marginTop: '4px' }}>
                    {totals.penaltiesSaved && totals.penaltiesSaved > 0
                      ? `${language === 'bg' ? 'Спасени дузпи:' : 'Pen. saved:'} ${totals.penaltiesSaved}`
                      : per90Factor > 0 && totals.saves > 0
                      ? `${(totals.saves * per90Factor).toFixed(2)} ${language === 'bg' ? 'спас./90\'' : 'saves/90\''}`
                      : ''}
                  </div>
                </div>
              ) : (
                (totals.foulsCommitted > 0 ||
                  totals.foulsDrawn > 0 ||
                  totals.yellowCards > 0 ||
                  totals.redCards > 0) && (
                  <div
                    style={{
                      background: '#080e16',
                      border: '1px solid #182434',
                      borderRadius: '12px',
                      padding: '12px 14px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div style={{ fontSize: '10px', color: '#8f9cae', marginBottom: '4px', fontWeight: 700 }}>
                      {language === 'bg' ? 'Фалове & Картони' : 'Fouls & Cards'}
                    </div>
                    <div
                      style={{
                        fontSize: '18px',
                        fontWeight: 900,
                        fontFamily: 'monospace',
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                      }}
                    >
                      {totals.yellowCards > 0 && (
                        <span style={{ color: '#FACC15' }}>🟨 {totals.yellowCards}</span>
                      )}
                      {totals.redCards > 0 && (
                        <span style={{ color: '#EF4444' }}>🟥 {totals.redCards}</span>
                      )}
                      {totals.yellowCards === 0 && totals.redCards === 0 && (
                        <span style={{ fontSize: '14px', color: '#43f08a' }}>
                          {language === 'bg' ? '0 Картона' : 'Clean Record'}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '11px', color: '#8f9cae', marginTop: '4px' }}>
                      {totals.foulsCommitted > 0 && (
                        <span>
                          {language === 'bg' ? 'Фал:' : 'Fouls:'} {totals.foulsCommitted}
                        </span>
                      )}
                      {totals.foulsCommitted > 0 && totals.foulsDrawn > 0 && ' • '}
                      {totals.foulsDrawn > 0 && (
                        <span style={{ color: '#43f08a' }}>
                          {language === 'bg' ? 'Спеч.:' : 'Won:'} {totals.foulsDrawn}
                        </span>
                      )}
                    </div>
                  </div>
                )
              )}
            </div>
          );
        })()}
      </div>

      {/* =================================================================== */}
      {/* PLAYER VS PLAYER HEAD-TO-HEAD & 5-AXIS RADAR COMPARISON MODULE */}
      {/* =================================================================== */}
      {isCompareOpen && (
        <div
          style={{
            background: 'linear-gradient(135deg, #09131e 0%, #0b1623 100%)',
            border: '1px solid rgba(56,189,248,0.4)',
            borderRadius: '18px',
            padding: '24px',
            marginBottom: '24px',
            boxShadow: '0 16px 40px rgba(0,0,0,0.55)',
          }}
        >
          {/* Comparison Header & Search Bar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: '16px',
              flexWrap: 'wrap',
              borderBottom: '1px solid #162638',
              paddingBottom: '16px',
              marginBottom: '18px',
            }}
          >
            <div>
              <div style={{ fontSize: '17px', fontWeight: 900, color: '#ffffff' }}>
                {ct.title}
              </div>
              <div style={{ fontSize: '12px', color: '#8f9cae', marginTop: '4px' }}>
                {ct.subtitle}
              </div>
            </div>

            {/* Search Second Player Box */}
            <div style={{ position: 'relative', minWidth: '310px', flex: '0 1 380px' }}>
              <input
                type="text"
                value={compareQuery}
                onChange={(e) => setCompareQuery(e.target.value)}
                placeholder={ct.searchSecondPlaceholder}
                style={{
                  width: '100%',
                  background: '#060c14',
                  border: '1px solid #1e334a',
                  borderRadius: '10px',
                  padding: '9px 14px',
                  color: '#ffffff',
                  fontSize: '12px',
                  outline: 'none',
                }}
              />
              {compareQuery.trim().length >= 3 && (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    left: 0,
                    right: 0,
                    background: '#0b131e',
                    border: '1px solid #243b55',
                    borderRadius: '12px',
                    boxShadow: '0 16px 40px rgba(0,0,0,0.85)',
                    zIndex: 70,
                    maxHeight: '280px',
                    overflowY: 'auto',
                    padding: '6px',
                  }}
                >
                  {compareSearching ? (
                    <div style={{ padding: '12px', fontSize: '12px', color: '#8f9cae', textAlign: 'center' }}>
                      {pt.searchingGlobal}
                    </div>
                  ) : compareResults.length === 0 ? (
                    <div style={{ padding: '12px', fontSize: '12px', color: '#8f9cae', textAlign: 'center' }}>
                      {pt.noPlayersFound} „{compareQuery}“
                    </div>
                  ) : (
                    compareResults.map((hit) => (
                      <div
                        key={hit.id}
                        onClick={() => {
                          setCompareQuery('');
                          setCompareResults([]);
                          loadComparisonPlayer(hit.id, hit.name);
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          padding: '8px 10px',
                          borderRadius: '8px',
                          cursor: 'pointer',
                        }}
                      >
                        {hit.photo && (
                          <img
                            src={hit.photo}
                            alt={hit.name}
                            style={{ width: '30px', height: '30px', borderRadius: '50%', objectFit: 'cover' }}
                          />
                        )}
                        <div>
                          <div style={{ fontSize: '13px', fontWeight: 700, color: '#ffffff' }}>
                            {hit.name}
                          </div>
                          <div style={{ fontSize: '11px', color: '#8f9cae' }}>
                            {[hit.position ? translatePosition(hit.position) : '', hit.nationality]
                              .filter(Boolean)
                              .join(' · ')}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Quick Preset Player Buttons */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              flexWrap: 'wrap',
              marginBottom: '20px',
            }}
          >
            <span style={{ fontSize: '11px', color: '#8f9cae', fontWeight: 700 }}>
              {ct.quickPickLabel}
            </span>
            {QUICK_COMPARE_PRESETS.filter((p) => p.id !== (player?.id || target.playerId)).map(
              (preset) => {
                const isSelectedPreset = compareIntel?.player?.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() => loadComparisonPlayer(preset.id, preset.name)}
                    style={{
                      background: isSelectedPreset ? 'rgba(56,189,248,0.22)' : '#070d15',
                      border: `1px solid ${isSelectedPreset ? '#38bdf8' : '#182738'}`,
                      color: isSelectedPreset ? '#38bdf8' : '#cbd5e1',
                      borderRadius: '8px',
                      padding: '5px 11px',
                      fontSize: '11px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    ⚔️ {preset.name} ({preset.club})
                  </button>
                );
              }
            )}
          </div>

          {compareLoading ? (
            <div style={{ padding: '36px', textAlign: 'center', color: '#38bdf8', fontSize: '13px', fontWeight: 700 }}>
              {ct.loadingSecond}
            </div>
          ) : !compareIntel || !totals ? (
            <div style={{ padding: '28px', textAlign: 'center', color: '#8f9cae', fontSize: '13px' }}>
              {ct.selectPrompt}
            </div>
          ) : (
            (() => {
              const p2 = compareIntel.player;
              const t1 = totals;
              const t2 = compareIntel.totals || compareIntel.summary || {
                appearances: 0,
                lineups: 0,
                minutes: 0,
                goals: 0,
                assists: 0,
                shotsTotal: 0,
                shotsOn: 0,
                passesTotal: 0,
                passesKey: 0,
                dribblesAttempts: 0,
                dribblesSuccess: 0,
                duelsTotal: 0,
                duelsWon: 0,
                tacklesTotal: 0,
                interceptions: 0,
                yellowCards: 0,
                redCards: 0,
                penaltiesScored: 0,
                penaltiesMissed: 0,
                avgRating: null,
              };

              const min90_1 = Math.max(1, t1.minutes / 90);
              const min90_2 = Math.max(1, t2.minutes / 90);

              const goals90_1 = Number((t1.goals / min90_1).toFixed(2));
              const goals90_2 = Number((t2.goals / min90_2).toFixed(2));

              const assists90_1 = Number((t1.assists / min90_1).toFixed(2));
              const assists90_2 = Number((t2.assists / min90_2).toFixed(2));

              const shotAcc_1 =
                t1.shotsTotal > 0 ? Math.round((t1.shotsOn / t1.shotsTotal) * 100) : 0;
              const shotAcc_2 =
                t2.shotsTotal > 0 ? Math.round((t2.shotsOn / t2.shotsTotal) * 100) : 0;

              const keyPass90_1 = Number((t1.passesKey / min90_1).toFixed(2));
              const keyPass90_2 = Number((t2.passesKey / min90_2).toFixed(2));

              const duelsPct_1 =
                t1.duelsTotal > 0 ? Math.round((t1.duelsWon / t1.duelsTotal) * 100) : 0;
              const duelsPct_2 =
                t2.duelsTotal > 0 ? Math.round((t2.duelsWon / t2.duelsTotal) * 100) : 0;

              const rating_1 = Number(t1.avgRating || 6.8);
              const rating_2 = Number(t2.avgRating || 6.8);

              // 5-Axis Radar normalized values (0.15 to 1.0)
              const radarAxes = [
                {
                  label: ct.axisGoals90,
                  n1: Math.min(1, Math.max(0.15, goals90_1 / 1.0)),
                  n2: Math.min(1, Math.max(0.15, goals90_2 / 1.0)),
                },
                {
                  label: ct.axisAssists90,
                  n1: Math.min(1, Math.max(0.15, assists90_1 / 0.55)),
                  n2: Math.min(1, Math.max(0.15, assists90_2 / 0.55)),
                },
                {
                  label: ct.axisShotAcc,
                  n1: Math.min(1, Math.max(0.15, shotAcc_1 / 75)),
                  n2: Math.min(1, Math.max(0.15, shotAcc_2 / 75)),
                },
                {
                  label: ct.axisKeyPasses90,
                  n1: Math.min(1, Math.max(0.15, keyPass90_1 / 2.8)),
                  n2: Math.min(1, Math.max(0.15, keyPass90_2 / 2.8)),
                },
                {
                  label: ct.axisDuelsPct,
                  n1: Math.min(1, Math.max(0.15, duelsPct_1 / 70)),
                  n2: Math.min(1, Math.max(0.15, duelsPct_2 / 70)),
                },
              ];

              const cx = 140;
              const cy = 135;
              const maxR = 90;
              const getRadarPoint = (axisIdx: number, normVal: number) => {
                const angle = -Math.PI / 2 + (axisIdx * 2 * Math.PI) / 5;
                const r = normVal * maxR;
                return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
              };

              const poly1 = radarAxes.map((ax, i) => getRadarPoint(i, ax.n1)).join(' ');
              const poly2 = radarAxes.map((ax, i) => getRadarPoint(i, ax.n2)).join(' ');

              const shotsOff_1 = Math.max(0, (t1.shotsTotal || 0) - (t1.shotsOn || 0));
              const shotsOff_2 = Math.max(0, (t2.shotsTotal || 0) - (t2.shotsOn || 0));

              const h2hRows = [
                {
                  label: pt.thMatches,
                  v1: t1.appearances || 0,
                  v2: t2.appearances || 0,
                  d1: `${t1.appearances} (${t1.lineups})`,
                  d2: `${t2.appearances} (${t2.lineups})`,
                },
                {
                  label: pt.thMinutes,
                  v1: t1.minutes || 0,
                  v2: t2.minutes || 0,
                  d1: `${(t1.minutes || 0).toLocaleString()}'`,
                  d2: `${(t2.minutes || 0).toLocaleString()}'`,
                },
                {
                  label: pt.thGoals,
                  v1: t1.goals || 0,
                  v2: t2.goals || 0,
                  d1: String(t1.goals || 0),
                  d2: String(t2.goals || 0),
                },
                {
                  label: ct.metricGoals90,
                  v1: goals90_1,
                  v2: goals90_2,
                  d1: goals90_1.toFixed(2),
                  d2: goals90_2.toFixed(2),
                },
                {
                  label: pt.thAssists,
                  v1: t1.assists || 0,
                  v2: t2.assists || 0,
                  d1: String(t1.assists || 0),
                  d2: String(t2.assists || 0),
                },
                {
                  label: pt.thShots,
                  v1: t1.shotsOn || 0,
                  v2: t2.shotsOn || 0,
                  d1: `${t1.shotsOn}/${t1.shotsTotal} (${shotAcc_1}%)`,
                  d2: `${t2.shotsOn}/${t2.shotsTotal} (${shotAcc_2}%)`,
                },
                {
                  label: language === 'bg' ? 'Неточни удари' : 'Shots Off Target',
                  v1: shotsOff_1,
                  v2: shotsOff_2,
                  d1: String(shotsOff_1),
                  d2: String(shotsOff_2),
                },
                {
                  label: pt.rowTotalPasses,
                  v1: t1.passesTotal || 0,
                  v2: t2.passesTotal || 0,
                  d1: (t1.passesTotal || 0).toLocaleString(),
                  d2: (t2.passesTotal || 0).toLocaleString(),
                },
                {
                  label: pt.thKeyPasses,
                  v1: t1.passesKey || 0,
                  v2: t2.passesKey || 0,
                  d1: String(t1.passesKey || 0),
                  d2: String(t2.passesKey || 0),
                },
                {
                  label: pt.thDribbles,
                  v1: t1.dribblesSuccess || 0,
                  v2: t2.dribblesSuccess || 0,
                  d1: `${t1.dribblesSuccess}/${t1.dribblesAttempts}`,
                  d2: `${t2.dribblesSuccess}/${t2.dribblesAttempts}`,
                },
                {
                  label: pt.rowTacklesTotal,
                  v1: t1.tacklesTotal || 0,
                  v2: t2.tacklesTotal || 0,
                  d1: String(t1.tacklesTotal || 0),
                  d2: String(t2.tacklesTotal || 0),
                },
                {
                  label: pt.rowInterceptions,
                  v1: t1.interceptions || 0,
                  v2: t2.interceptions || 0,
                  d1: String(t1.interceptions || 0),
                  d2: String(t2.interceptions || 0),
                },
                {
                  label: pt.thDuels,
                  v1: t1.duelsWon || 0,
                  v2: t2.duelsWon || 0,
                  d1: `${t1.duelsWon}/${t1.duelsTotal} (${duelsPct_1}%)`,
                  d2: `${t2.duelsWon}/${t2.duelsTotal} (${duelsPct_2}%)`,
                },
                {
                  label: pt.rowFoulsCommitted,
                  v1: (t1 as any).foulsCommitted || 0,
                  v2: (t2 as any).foulsCommitted || 0,
                  d1: String((t1 as any).foulsCommitted || 0),
                  d2: String((t2 as any).foulsCommitted || 0),
                },
                {
                  label: pt.rowFoulsDrawn,
                  v1: (t1 as any).foulsDrawn || 0,
                  v2: (t2 as any).foulsDrawn || 0,
                  d1: String((t1 as any).foulsDrawn || 0),
                  d2: String((t2 as any).foulsDrawn || 0),
                },
                {
                  label: pt.rowYellowRedCards,
                  v1: (t1.yellowCards || 0) + (t1.redCards || 0),
                  v2: (t2.yellowCards || 0) + (t2.redCards || 0),
                  d1: `${t1.yellowCards || 0}🟨 / ${t1.redCards || 0}🟥`,
                  d2: `${t2.yellowCards || 0}🟨 / ${t2.redCards || 0}🟥`,
                },
                {
                  label: ct.metricRating,
                  v1: t1.avgRating ? rating_1 : 0,
                  v2: t2.avgRating ? rating_2 : 0,
                  d1: t1.avgRating ? `★ ${Number(t1.avgRating).toFixed(2)}` : '—',
                  d2: t2.avgRating ? `★ ${Number(t2.avgRating).toFixed(2)}` : '—',
                },
              ].filter((row) => row.v1 > 0 || row.v2 > 0);

              return (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
                    gap: '22px',
                    alignItems: 'center',
                  }}
                >
                  {/* Left Column: Both Player Badges + 5-Axis SVG Radar */}
                  <div
                    style={{
                      background: '#070c14',
                      border: '1px solid #162436',
                      borderRadius: '14px',
                      padding: '18px',
                    }}
                  >
                    {/* Player 1 vs Player 2 Header Cards */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        marginBottom: '14px',
                      }}
                    >
                      {/* Player 1 (Emerald) */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        {displayPhoto && (
                          <img
                            src={displayPhoto}
                            alt={displayName}
                            style={{
                              width: '44px',
                              height: '44px',
                              borderRadius: '50%',
                              border: '2px solid #43f08a',
                              objectFit: 'cover',
                            }}
                          />
                        )}
                        <div>
                          <div style={{ fontSize: '14px', fontWeight: 800, color: '#43f08a' }}>
                            {displayName}
                          </div>
                          <div style={{ fontSize: '11px', color: '#8f9cae' }}>
                            {currentTeamName}
                          </div>
                        </div>
                      </div>

                      <span
                        style={{
                          fontFamily: 'monospace',
                          fontSize: '12px',
                          fontWeight: 900,
                          color: '#fbbf24',
                          background: 'rgba(251,191,36,0.12)',
                          padding: '4px 9px',
                          borderRadius: '999px',
                        }}
                      >
                        VS
                      </span>

                      {/* Player 2 (Cyan) */}
                      <div
                        onClick={() => {
                          if (p2?.id) {
                            openPlayerProfile({
                              playerId: p2.id,
                              playerName: p2.name,
                              playerPhoto: p2.photo,
                            });
                          }
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          cursor: 'pointer',
                          textAlign: 'right',
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '14px', fontWeight: 800, color: '#38bdf8' }}>
                            {p2?.name || 'Player 2'}
                          </div>
                          <div style={{ fontSize: '11px', color: '#8f9cae' }}>
                            {p2?.currentTeam?.name || compareIntel.primaryTeam?.name || ''}
                          </div>
                        </div>
                        {p2?.photo && (
                          <img
                            src={p2.photo}
                            alt={p2.name}
                            style={{
                              width: '44px',
                              height: '44px',
                              borderRadius: '50%',
                              border: '2px solid #38bdf8',
                              objectFit: 'cover',
                            }}
                          />
                        )}
                      </div>
                    </div>

                    <div
                      style={{
                        textAlign: 'center',
                        fontSize: '11px',
                        color: '#8f9cae',
                        fontWeight: 700,
                        marginBottom: '6px',
                      }}
                    >
                      {ct.radarTitle}
                    </div>

                    {/* 5-Axis SVG Polygon Radar */}
                    <div style={{ display: 'flex', justifyContent: 'center' }}>
                      <svg viewBox="0 0 280 265" style={{ width: '100%', maxWidth: '300px' }}>
                        {[0.25, 0.5, 0.75, 1.0].map((lvl) => (
                          <polygon
                            key={lvl}
                            points={[0, 1, 2, 3, 4].map((i) => getRadarPoint(i, lvl)).join(' ')}
                            fill="none"
                            stroke="#182738"
                            strokeWidth="1"
                          />
                        ))}
                        {[0, 1, 2, 3, 4].map((i) => {
                          const endPt = getRadarPoint(i, 1.0).split(',');
                          const labelPt = getRadarPoint(i, 1.24).split(',');
                          return (
                            <g key={i}>
                              <line
                                x1={cx}
                                y1={cy}
                                x2={endPt[0]}
                                y2={endPt[1]}
                                stroke="#1e3148"
                                strokeWidth="1"
                              />
                              <text
                                x={labelPt[0]}
                                y={labelPt[1]}
                                textAnchor="middle"
                                dominantBaseline="middle"
                                fill="#cbd5e1"
                                fontSize="9.5"
                                fontWeight="700"
                              >
                                {radarAxes[i].label}
                              </text>
                            </g>
                          );
                        })}
                        {/* Player 1 Polygon (Emerald) */}
                        <polygon
                          points={poly1}
                          fill="rgba(67, 240, 138, 0.25)"
                          stroke="#43f08a"
                          strokeWidth="2.2"
                        />
                        {/* Player 2 Polygon (Cyan) */}
                        <polygon
                          points={poly2}
                          fill="rgba(56, 189, 248, 0.25)"
                          stroke="#38bdf8"
                          strokeWidth="2.2"
                        />
                      </svg>
                    </div>
                  </div>

                  {/* Right Column: Head-to-Head Dual Progress Bars */}
                  <div
                    style={{
                      background: '#070c14',
                      border: '1px solid #162436',
                      borderRadius: '14px',
                      padding: '18px',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '13px',
                        fontWeight: 800,
                        color: '#ffffff',
                        marginBottom: '12px',
                      }}
                    >
                      {ct.h2hMetricsTitle}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
                      {h2hRows.map((row, idx) => {
                        const sum = Math.max(0.01, row.v1 + row.v2);
                        const pct1 = Math.round((row.v1 / sum) * 100);
                        const pct2 = 100 - pct1;
                        const p1Leads = row.v1 > row.v2;
                        const p2Leads = row.v2 > row.v1;

                        return (
                          <div key={idx}>
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                fontSize: '11.5px',
                                marginBottom: '3px',
                                fontFamily: 'monospace',
                              }}
                            >
                              <span
                                style={{
                                  fontWeight: p1Leads ? 900 : 600,
                                  color: p1Leads ? '#43f08a' : '#cbd5e1',
                                }}
                              >
                                {row.d1}
                              </span>
                              <span
                                style={{
                                  fontFamily: 'sans-serif',
                                  fontSize: '11px',
                                  color: '#8f9cae',
                                  fontWeight: 700,
                                }}
                              >
                                {row.label}
                              </span>
                              <span
                                style={{
                                  fontWeight: p2Leads ? 900 : 600,
                                  color: p2Leads ? '#38bdf8' : '#cbd5e1',
                                }}
                              >
                                {row.d2}
                              </span>
                            </div>

                            <div
                              style={{
                                display: 'flex',
                                height: '6px',
                                borderRadius: '999px',
                                overflow: 'hidden',
                                background: '#111d2b',
                                gap: '2px',
                              }}
                            >
                              <div
                                style={{
                                  width: `${pct1}%`,
                                  background: p1Leads ? '#43f08a' : 'rgba(67,240,138,0.4)',
                                  transition: 'width 300ms',
                                }}
                              />
                              <div
                                style={{
                                  width: `${pct2}%`,
                                  background: p2Leads ? '#38bdf8' : 'rgba(56,189,248,0.4)',
                                  transition: 'width 300ms',
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })()
          )}
        </div>
      )}

      {/* Sub-Navigation Tabs + Season Selector */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          marginBottom: '22px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {[
            {
              id: 'stats' as SubTab,
              label: `📊 ${pt.tabStats} (${statistics.length})`,
            },
            {
              id: 'transfers' as SubTab,
              label: `🔄 ${pt.tabTransfers} (${transfers.length})`,
            },
            {
              id: 'trophies' as SubTab,
              label: `🏆 ${pt.tabTrophies} (${trophies.length})`,
            },
            {
              id: 'sidelined' as SubTab,
              label: `🏥 ${pt.tabSidelined} (${sidelined.length})`,
            },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  background: isActive ? '#22c55e' : '#0b111a',
                  color: isActive ? '#04130b' : '#cbd5e1',
                  border: `1px solid ${isActive ? '#43f08a' : '#182434'}`,
                  borderRadius: '12px',
                  padding: '9px 18px',
                  fontSize: '13px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  transition: 'all 150ms',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Season Selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '12px', color: '#8f9cae', fontWeight: 700 }}>
            {pt.seasonLabel}
          </span>
          {[
            {
              key: 'auto',
              label: intel?.season
                ? `${pt.currentSeason} (${intel.season}/${String(intel.season + 1).slice(-2)})`
                : pt.currentSeason,
            },
            { key: '2025', label: '2025/26' },
            { key: '2024', label: '2024/25' },
            { key: '2023', label: '2023/24' },
          ].map((s) => {
            const isSel = selectedSeason === s.key;
            return (
              <button
                key={s.key}
                onClick={() => setSelectedSeason(s.key)}
                style={{
                  background: isSel ? 'rgba(67,240,138,0.16)' : '#0b111a',
                  color: isSel ? '#43f08a' : '#cbd5e1',
                  border: `1px solid ${isSel ? '#43f08a' : '#182434'}`,
                  borderRadius: '8px',
                  padding: '6px 11px',
                  fontSize: '11px',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Loading & Error states */}
      {loading && (
        <div
          style={{
            background: '#0b111a',
            border: '1px solid #182434',
            borderRadius: '16px',
            padding: '48px',
            textAlign: 'center',
            color: '#cbd5e1',
          }}
        >
          {pt.loadingDossier}{' '}
          <strong style={{ color: '#43f08a' }}>{displayName}</strong>...
        </div>
      )}

      {!loading && errorMsg && (
        <div
          style={{
            background: 'rgba(239,68,68,0.08)',
            border: '1px solid rgba(239,68,68,0.3)',
            borderRadius: '16px',
            padding: '28px',
            textAlign: 'center',
            color: '#F87171',
          }}
        >
          <div style={{ fontSize: '15px', fontWeight: 700, marginBottom: '6px' }}>
            {errorMsg}
          </div>
          <div style={{ fontSize: '12px', color: '#cbd5e1' }}>
            {pt.errorSearchHint}
          </div>
        </div>
      )}

      {/* TAB 1: COMPETITION STATISTICS */}
      {!loading && !errorMsg && activeTab === 'stats' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Summary Table Across Competitions */}
          <div
            style={{
              background: '#0b111a',
              border: '1px solid #182434',
              borderRadius: '16px',
              padding: '22px',
              overflowX: 'auto',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '16px',
                flexWrap: 'wrap',
                gap: '8px',
              }}
            >
              <div>
                <div style={{ fontSize: '16px', fontWeight: 800, color: '#ffffff' }}>
                  {pt.seasonStatsTitle} (
                  {intel?.season ? `${intel.season}/${String(intel.season + 1).slice(-2)}` : pt.currentSeason})
                </div>
                <div style={{ fontSize: '12px', color: '#8f9cae' }}>
                  {pt.seasonStatsSub}
                </div>
              </div>
            </div>

            {(() => {
              const activeStats = statistics.filter(
                (s) => (s.appearances || 0) > 0 || (s.minutes || 0) > 0
              );
              const displayStats = activeStats.length > 0 ? activeStats : statistics;

              if (displayStats.length === 0) {
                return (
                  <div
                    style={{
                      padding: '28px',
                      textAlign: 'center',
                      color: '#8f9cae',
                      fontSize: '13px',
                    }}
                  >
                    {pt.noStatsForSeason}
                  </div>
                );
              }

              return (
                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    fontSize: '12px',
                  }}
                >
                  <thead>
                    <tr
                      style={{
                        borderBottom: '1px solid #182434',
                        color: '#8f9cae',
                        fontSize: '11px',
                        textAlign: 'left',
                      }}
                    >
                      <th style={{ padding: '10px 8px' }}>{pt.thTournament}</th>
                      <th style={{ padding: '10px 8px' }}>{pt.thClub}</th>
                      <th style={{ padding: '10px 8px', textAlign: 'center' }}>{pt.thMatches}</th>
                      <th style={{ padding: '10px 8px', textAlign: 'center' }}>{pt.thMinutes}</th>
                      <th style={{ padding: '10px 8px', textAlign: 'center' }}>{pt.thGoals}</th>
                      <th style={{ padding: '10px 8px', textAlign: 'center' }}>{pt.thAssists}</th>
                      <th style={{ padding: '10px 8px', textAlign: 'center' }}>{pt.thShots}</th>
                      <th style={{ padding: '10px 8px', textAlign: 'center' }}>
                        {language === 'bg' ? 'Пасове (Ключови)' : 'Passes (Key)'}
                      </th>
                      <th style={{ padding: '10px 8px', textAlign: 'center' }}>
                        {language === 'bg' ? 'Отнети / Пресеч.' : 'Tackles / Int.'}
                      </th>
                      <th style={{ padding: '10px 8px', textAlign: 'center' }}>{pt.thDuels}</th>
                      <th style={{ padding: '10px 8px', textAlign: 'center' }}>
                        {language === 'bg' ? 'Фалове / Картони' : 'Fouls / Cards'}
                      </th>
                      <th style={{ padding: '10px 8px', textAlign: 'center' }}>{pt.thRating}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayStats.map((st, idx) => {
                      const stInterceptions = st.interceptions ?? st.tacklesInterceptions ?? 0;
                      const stBlocks = st.blocks ?? st.tacklesBlocks ?? 0;
                      return (
                        <tr
                          key={`${st.leagueId}-${st.teamId}-${idx}`}
                          style={{
                            borderBottom: '1px solid #141f2e',
                          }}
                        >
                          <td style={{ padding: '12px 8px', fontWeight: 700 }}>
                            <div
                              onClick={() => {
                                if (st.leagueId && onOpenLeague) {
                                  onOpenLeague(st.leagueId, st.leagueName, st.leagueCountry);
                                }
                              }}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '8px',
                                cursor: st.leagueId && onOpenLeague ? 'pointer' : 'default',
                                color: '#ffffff',
                              }}
                            >
                              {st.leagueLogo && (
                                <img
                                  src={st.leagueLogo}
                                  alt=""
                                  style={{ width: '18px', height: '18px', objectFit: 'contain' }}
                                />
                              )}
                              <div>
                                <div>{st.leagueName || '—'}</div>
                                {st.leagueCountry && (
                                  <div style={{ fontSize: '10px', color: '#8f9cae', fontWeight: 500 }}>
                                    {st.leagueCountry}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>

                          <td style={{ padding: '12px 8px' }}>
                            <div
                              onClick={(e) =>
                                st.teamName &&
                                openTeamProfile(
                                  {
                                    teamId: st.teamId || undefined,
                                    teamName: st.teamName,
                                    teamLogo: st.teamLogo || undefined,
                                    leagueId: st.leagueId || undefined,
                                    leagueName: st.leagueName || undefined,
                                  },
                                  e
                                )
                              }
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                cursor: 'pointer',
                                color: '#cbd5e1',
                                fontWeight: 600,
                              }}
                            >
                              {st.teamLogo && (
                                <img
                                  src={st.teamLogo}
                                  alt=""
                                  style={{ width: '16px', height: '16px', objectFit: 'contain' }}
                                />
                              )}
                              {st.teamName || '—'}
                            </div>
                          </td>

                          <td
                            style={{
                              padding: '12px 8px',
                              textAlign: 'center',
                              fontFamily: 'monospace',
                              fontWeight: 700,
                              color: '#ffffff',
                            }}
                          >
                            {st.appearances}{' '}
                            <span style={{ color: '#8f9cae', fontWeight: 400 }}>
                              ({st.lineups})
                            </span>
                          </td>

                          <td
                            style={{
                              padding: '12px 8px',
                              textAlign: 'center',
                              fontFamily: 'monospace',
                              color: '#cbd5e1',
                            }}
                          >
                            {st.minutes > 0 ? `${st.minutes}'` : '—'}
                          </td>

                          <td
                            style={{
                              padding: '12px 8px',
                              textAlign: 'center',
                              fontFamily: 'monospace',
                              fontWeight: 800,
                              color: st.goals > 0 ? '#43f08a' : '#475569',
                            }}
                          >
                            {st.goals > 0 ? st.goals : '—'}
                          </td>

                          <td
                            style={{
                              padding: '12px 8px',
                              textAlign: 'center',
                              fontFamily: 'monospace',
                              fontWeight: 700,
                              color: st.assists > 0 ? '#38bdf8' : '#475569',
                            }}
                          >
                            {st.assists > 0 ? st.assists : '—'}
                          </td>

                          <td
                            style={{
                              padding: '12px 8px',
                              textAlign: 'center',
                              fontFamily: 'monospace',
                              color: st.shotsTotal > 0 ? '#ffffff' : '#475569',
                            }}
                          >
                            {st.shotsTotal > 0 ? (
                              <>
                                {st.shotsTotal}{' '}
                                <span style={{ color: '#43f08a' }}>({st.shotsOn})</span>
                              </>
                            ) : (
                              '—'
                            )}
                          </td>

                          <td
                            style={{
                              padding: '12px 8px',
                              textAlign: 'center',
                              fontFamily: 'monospace',
                              color: st.passesTotal > 0 || st.passesKey > 0 ? '#38bdf8' : '#475569',
                              fontWeight: 600,
                            }}
                          >
                            {st.passesTotal > 0 || st.passesKey > 0 ? (
                              <div>
                                <span>{st.passesTotal > 0 ? st.passesTotal : ''}</span>
                                {st.passesKey > 0 && (
                                  <span style={{ color: '#fbbf24', marginLeft: '4px' }}>
                                    ({st.passesKey} 🔑)
                                  </span>
                                )}
                                {st.passesAccuracy ? (
                                  <div style={{ fontSize: '10px', color: '#8f9cae' }}>
                                    {st.passesAccuracy}% {language === 'bg' ? 'точн.' : 'acc.'}
                                  </div>
                                ) : null}
                              </div>
                            ) : (
                              '—'
                            )}
                          </td>

                          <td
                            style={{
                              padding: '12px 8px',
                              textAlign: 'center',
                              fontFamily: 'monospace',
                              color:
                                st.tacklesTotal > 0 || stInterceptions > 0 || stBlocks > 0
                                  ? '#fbbf24'
                                  : '#475569',
                            }}
                          >
                            {st.tacklesTotal > 0 || stInterceptions > 0 || stBlocks > 0 ? (
                              <span>
                                {st.tacklesTotal}T / {stInterceptions}I
                                {stBlocks > 0 ? ` / ${stBlocks}B` : ''}
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>

                          <td
                            style={{
                              padding: '12px 8px',
                              textAlign: 'center',
                              fontFamily: 'monospace',
                              color: st.duelsTotal > 0 ? '#cbd5e1' : '#475569',
                            }}
                          >
                            {st.duelsTotal > 0 ? (
                              <div>
                                <span>
                                  {st.duelsWon}/{st.duelsTotal}
                                </span>
                                <div style={{ fontSize: '10px', color: '#43f08a' }}>
                                  {Math.round((st.duelsWon / st.duelsTotal) * 100)}%
                                </div>
                              </div>
                            ) : (
                              '—'
                            )}
                          </td>

                          <td
                            style={{
                              padding: '12px 8px',
                              textAlign: 'center',
                              fontFamily: 'monospace',
                            }}
                          >
                            {st.yellowCards > 0 ||
                            st.redCards > 0 ||
                            st.foulsCommitted > 0 ? (
                              <div>
                                <div style={{ display: 'inline-flex', gap: '6px' }}>
                                  {st.yellowCards > 0 && (
                                    <span style={{ color: '#FACC15', fontWeight: 700 }}>
                                      🟨 {st.yellowCards}
                                    </span>
                                  )}
                                  {st.redCards > 0 && (
                                    <span style={{ color: '#EF4444', fontWeight: 700 }}>
                                      🟥 {st.redCards}
                                    </span>
                                  )}
                                </div>
                                {st.foulsCommitted > 0 && (
                                  <div style={{ fontSize: '10px', color: '#8f9cae' }}>
                                    {language === 'bg' ? 'Фал:' : 'Fouls:'} {st.foulsCommitted}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span style={{ color: '#475569' }}>—</span>
                            )}
                          </td>

                          <td
                            style={{
                              padding: '12px 8px',
                              textAlign: 'center',
                              fontFamily: 'monospace',
                              fontWeight: 800,
                            }}
                          >
                            {st.rating ? (
                              <span
                                style={{
                                  background:
                                    Number(st.rating) >= 7.2
                                      ? 'rgba(67,240,138,0.16)'
                                      : 'rgba(255,255,255,0.06)',
                                  color:
                                    Number(st.rating) >= 7.2 ? '#43f08a' : '#ffffff',
                                  padding: '3px 8px',
                                  borderRadius: '6px',
                                }}
                              >
                                {Number(st.rating).toFixed(2)}
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              );
            })()}
          </div>

          {/* =================================================================== */}
          {/* 4 СТРУКТУРИРАНИ ТЕМАТИЧНИ КАРТИ С МЕТРИКИ НА 90 МИНУТИ & ОБЩО */}
          {/* (Атака & Удари • Пасове & Креативност • Защита & Вратар • Дисциплина & Време) */}
          {/* =================================================================== */}
          {totals && (() => {
            const mins = totals.minutes || 0;
            const per90 = (val: number) => {
              if (!val || val <= 0 || mins < 45) return null;
              return ((val / mins) * 90).toFixed(2);
            };
            const shotsOff = Math.max(0, (totals.shotsTotal || 0) - (totals.shotsOn || 0));
            const shotAcc =
              totals.shotsTotal > 0 && totals.shotsOn > 0
                ? Math.round((totals.shotsOn / totals.shotsTotal) * 100)
                : null;
            const dribbleAcc =
              totals.dribblesAttempts > 0 && totals.dribblesSuccess > 0
                ? Math.round((totals.dribblesSuccess / totals.dribblesAttempts) * 100)
                : null;
            const duelAcc =
              totals.duelsTotal > 0 && totals.duelsWon > 0
                ? Math.round((totals.duelsWon / totals.duelsTotal) * 100)
                : null;
            const starterPct =
              totals.appearances > 0
                ? Math.round(((totals.lineups || 0) / totals.appearances) * 100)
                : 0;
            const gaTotal = (totals.goals || 0) + (totals.assists || 0);

            type StatRow = {
              label: string;
              per90Val?: string | null;
              totalVal: string | number;
              barPct?: number | null;
              accentColor?: string;
            };

            const attackRows: StatRow[] = [
              totals.goals > 0
                ? {
                    label: pt.rowGoalsScored,
                    per90Val: per90(totals.goals),
                    totalVal: totals.goals,
                    accentColor: '#43f08a',
                  }
                : null,
              totals.assists > 0
                ? {
                    label: pt.rowGoalAssists,
                    per90Val: per90(totals.assists),
                    totalVal: totals.assists,
                    accentColor: '#38bdf8',
                  }
                : null,
              gaTotal > 0
                ? {
                    label: language === 'bg' ? 'Голово участие (Голове + Асист.)' : 'Goal Contributions (G+A)',
                    per90Val: per90(gaTotal),
                    totalVal: gaTotal,
                    accentColor: '#43f08a',
                  }
                : null,
              totals.shotsTotal > 0
                ? {
                    label: language === 'bg' ? 'Общо удари' : 'Total Shots',
                    per90Val: per90(totals.shotsTotal),
                    totalVal: totals.shotsTotal,
                  }
                : null,
              totals.shotsOn > 0
                ? {
                    label: language === 'bg' ? 'Точни удари в очертанията' : 'Shots On Target',
                    per90Val: per90(totals.shotsOn),
                    totalVal: totals.shotsOn,
                    accentColor: '#43f08a',
                  }
                : null,
              shotsOff > 0
                ? {
                    label: language === 'bg' ? 'Неточни удари (извън вратата)' : 'Shots Off Target',
                    per90Val: per90(shotsOff),
                    totalVal: shotsOff,
                  }
                : null,
              shotAcc !== null
                ? {
                    label: pt.rowShotAccuracy,
                    totalVal: `${shotAcc}%`,
                    barPct: shotAcc,
                    accentColor: '#43f08a',
                  }
                : null,
              totals.penaltiesScored > 0
                ? {
                    label: language === 'bg' ? 'Вкарани дузпи' : 'Penalties Scored',
                    totalVal: totals.penaltiesScored,
                    accentColor: '#fbbf24',
                  }
                : null,
              totals.penaltiesMissed > 0
                ? {
                    label: language === 'bg' ? 'Пропуснати дузпи' : 'Penalties Missed',
                    totalVal: totals.penaltiesMissed,
                    accentColor: '#f87171',
                  }
                : null,
              (totals.penaltiesWon || 0) > 0
                ? {
                    label: language === 'bg' ? 'Спечелени дузпи' : 'Penalties Won',
                    totalVal: totals.penaltiesWon || 0,
                    accentColor: '#43f08a',
                  }
                : null,
            ].filter(Boolean) as StatRow[];

            const playmakingRows: StatRow[] = [
              totals.passesTotal > 0
                ? {
                    label: pt.rowTotalPasses,
                    per90Val: per90(totals.passesTotal),
                    totalVal: totals.passesTotal.toLocaleString(),
                    accentColor: '#38bdf8',
                  }
                : null,
              totals.passesAccuracy
                ? {
                    label: language === 'bg' ? 'Точност на пасовете (%)' : 'Pass Accuracy (%)',
                    totalVal: `${totals.passesAccuracy}%`,
                    barPct: Number(totals.passesAccuracy),
                    accentColor: '#38bdf8',
                  }
                : null,
              totals.passesKey > 0
                ? {
                    label: pt.rowKeyPassesChances,
                    per90Val: per90(totals.passesKey),
                    totalVal: totals.passesKey,
                    accentColor: '#fbbf24',
                  }
                : null,
              totals.dribblesAttempts > 0
                ? {
                    label: pt.rowDribblesSuccessAtt,
                    per90Val: per90(totals.dribblesSuccess),
                    totalVal: `${totals.dribblesSuccess} / ${totals.dribblesAttempts}`,
                  }
                : null,
              dribbleAcc !== null
                ? {
                    label: pt.rowDribbleSuccessRate,
                    totalVal: `${dribbleAcc}%`,
                    barPct: dribbleAcc,
                    accentColor: '#38bdf8',
                  }
                : null,
              totals.foulsDrawn > 0
                ? {
                    label: pt.rowFoulsDrawn,
                    per90Val: per90(totals.foulsDrawn),
                    totalVal: totals.foulsDrawn,
                    accentColor: '#43f08a',
                  }
                : null,
            ].filter(Boolean) as StatRow[];

            const defenseRows: StatRow[] = [
              totals.tacklesTotal > 0
                ? {
                    label: pt.rowTacklesTotal,
                    per90Val: per90(totals.tacklesTotal),
                    totalVal: totals.tacklesTotal,
                    accentColor: '#fbbf24',
                  }
                : null,
              totals.interceptions > 0
                ? {
                    label: pt.rowInterceptions,
                    per90Val: per90(totals.interceptions),
                    totalVal: totals.interceptions,
                    accentColor: '#fbbf24',
                  }
                : null,
              (totals.blocks || 0) > 0
                ? {
                    label: language === 'bg' ? 'Блокирани удари' : 'Blocked Shots',
                    per90Val: per90(totals.blocks || 0),
                    totalVal: totals.blocks || 0,
                  }
                : null,
              totals.duelsTotal > 0
                ? {
                    label: pt.rowDuelsWon,
                    per90Val: per90(totals.duelsWon),
                    totalVal: `${totals.duelsWon} / ${totals.duelsTotal}`,
                  }
                : null,
              duelAcc !== null
                ? {
                    label: language === 'bg' ? 'Успеваемост в единоборства (%)' : 'Duels Won (%)',
                    totalVal: `${duelAcc}%`,
                    barPct: duelAcc,
                    accentColor: '#fbbf24',
                  }
                : null,
              totals.saves > 0
                ? {
                    label: language === 'bg' ? 'Вратарски спасявания' : 'Goalkeeper Saves',
                    per90Val: per90(totals.saves),
                    totalVal: totals.saves,
                    accentColor: '#43f08a',
                  }
                : null,
              totals.conceded > 0
                ? {
                    label: language === 'bg' ? 'Допуснати голове' : 'Goals Conceded',
                    per90Val: per90(totals.conceded),
                    totalVal: totals.conceded,
                    accentColor: '#f87171',
                  }
                : null,
              (totals.penaltiesSaved || 0) > 0
                ? {
                    label: language === 'bg' ? 'Спасени дузпи' : 'Penalties Saved',
                    totalVal: totals.penaltiesSaved || 0,
                    accentColor: '#43f08a',
                  }
                : null,
            ].filter(Boolean) as StatRow[];

            const disciplineAndTimeRows: StatRow[] = [
              totals.appearances > 0
                ? {
                    label: language === 'bg' ? 'Изиграни мачове (Титуляр)' : 'Matches Played (Starter)',
                    totalVal: `${totals.appearances} (${totals.lineups})`,
                  }
                : null,
              starterPct > 0
                ? {
                    label: language === 'bg' ? 'Дял мачове като титуляр (%)' : 'Starter Ratio (%)',
                    totalVal: `${starterPct}%`,
                    barPct: starterPct,
                    accentColor: '#38bdf8',
                  }
                : null,
              totals.minutes > 0
                ? {
                    label: language === 'bg' ? 'Изиграни минути (Ср./мач)' : 'Minutes Played (Avg/Match)',
                    totalVal: `${totals.minutes.toLocaleString()}' (${Math.round(
                      totals.minutes / Math.max(1, totals.appearances)
                    )}')`,
                    accentColor: '#38bdf8',
                  }
                : null,
              (totals.subIn || 0) > 0
                ? {
                    label: language === 'bg' ? 'Влизания като резерва' : 'Substituted In',
                    totalVal: totals.subIn || 0,
                  }
                : null,
              (totals.subOut || 0) > 0
                ? {
                    label: language === 'bg' ? 'Заменен по време на мач' : 'Substituted Out',
                    totalVal: totals.subOut || 0,
                  }
                : null,
              totals.foulsCommitted > 0
                ? {
                    label: pt.rowFoulsCommitted,
                    per90Val: per90(totals.foulsCommitted),
                    totalVal: totals.foulsCommitted,
                    accentColor: '#f87171',
                  }
                : null,
              totals.yellowCards > 0
                ? {
                    label: language === 'bg' ? 'Жълти картони' : 'Yellow Cards',
                    per90Val: per90(totals.yellowCards),
                    totalVal: `${totals.yellowCards} 🟨`,
                    accentColor: '#FACC15',
                  }
                : null,
              totals.redCards > 0
                ? {
                    label: language === 'bg' ? 'Червени картони' : 'Red Cards',
                    totalVal: `${totals.redCards} 🟥`,
                    accentColor: '#EF4444',
                  }
                : null,
              (totals.penaltiesCommitted || 0) > 0
                ? {
                    label: language === 'bg' ? 'Направени дузпи' : 'Penalties Committed',
                    totalVal: totals.penaltiesCommitted || 0,
                    accentColor: '#f87171',
                  }
                : null,
            ].filter(Boolean) as StatRow[];

            const renderPanel = (
              title: string,
              subtitle: string,
              headerColor: string,
              rows: StatRow[]
            ) => {
              if (rows.length === 0) return null;
              return (
                <div
                  style={{
                    background: '#0b111a',
                    border: '1px solid #182434',
                    borderRadius: '16px',
                    padding: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '12px',
                      paddingBottom: '10px',
                      borderBottom: '1px solid #182434',
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontSize: '14px',
                          fontWeight: 800,
                          color: headerColor,
                        }}
                      >
                        {title}
                      </div>
                      <div style={{ fontSize: '11px', color: '#8f9cae', marginTop: '2px' }}>
                        {subtitle}
                      </div>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        fontSize: '10px',
                        fontWeight: 700,
                        color: '#8f9cae',
                        textTransform: 'uppercase',
                      }}
                    >
                      <span>{language === 'bg' ? 'НА 90 МИН' : 'PER 90\''}</span>
                      <span>{language === 'bg' ? 'ОБЩО' : 'TOTAL'}</span>
                    </div>
                  </div>

                  {rows.map((row, i) => (
                    <div
                      key={i}
                      style={{
                        padding: '8px 0',
                        borderBottom: i < rows.length - 1 ? '1px solid #141f2e' : 'none',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                          fontSize: '12px',
                        }}
                      >
                        <span style={{ color: '#cbd5e1', fontWeight: 500 }}>{row.label}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          {row.per90Val && (
                            <span
                              style={{
                                fontFamily: 'monospace',
                                fontSize: '11px',
                                fontWeight: 700,
                                color: '#38bdf8',
                                background: 'rgba(56,189,248,0.1)',
                                border: '1px solid rgba(56,189,248,0.22)',
                                padding: '2px 6px',
                                borderRadius: '5px',
                              }}
                              title={language === 'bg' ? 'Средно на 90 изиграни минути' : 'Per 90 minutes played'}
                            >
                              {row.per90Val}/90'
                            </span>
                          )}
                          <span
                            style={{
                              fontFamily: 'monospace',
                              fontWeight: 800,
                              fontSize: '13px',
                              color: row.accentColor || '#ffffff',
                              minWidth: '46px',
                              textAlign: 'right',
                            }}
                          >
                            {row.totalVal}
                          </span>
                        </div>
                      </div>
                      {typeof row.barPct === 'number' && row.barPct > 0 && (
                        <div
                          style={{
                            width: '100%',
                            height: '5px',
                            background: '#141f2e',
                            borderRadius: '999px',
                            marginTop: '6px',
                            overflow: 'hidden',
                          }}
                        >
                          <div
                            style={{
                              width: `${Math.min(100, Math.max(4, row.barPct))}%`,
                              height: '100%',
                              background: row.accentColor || headerColor,
                              borderRadius: '999px',
                            }}
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              );
            };

            if (
              attackRows.length === 0 &&
              playmakingRows.length === 0 &&
              defenseRows.length === 0 &&
              disciplineAndTimeRows.length === 0
            ) {
              return null;
            }

            return (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                  gap: '16px',
                }}
              >
                {renderPanel(
                  pt.cardAttackTitle,
                  language === 'bg' ? 'Голове, точни/неточни удари & ефективност' : 'Goals, shots on/off target & efficiency',
                  '#43f08a',
                  attackRows
                )}
                {renderPanel(
                  pt.cardPlaymakingTitle,
                  language === 'bg' ? 'Пасове, точност %, ключови подавания & дрибъл' : 'Passes, accuracy %, key passes & dribbles',
                  '#38bdf8',
                  playmakingRows
                )}
                {renderPanel(
                  pt.cardDefenseTitle,
                  language === 'bg' ? 'Отнети топки, пресичания, блокове, дуели & вратар' : 'Tackles, interceptions, blocks, duels & GK',
                  '#fbbf24',
                  defenseRows
                )}
                {renderPanel(
                  language === 'bg' ? '⚖️ Дисциплина, Фалове & Игрово време' : '⚖️ Discipline, Fouls & Playing Time',
                  language === 'bg' ? 'Титуляр %, минути, смени, фалове & картони' : 'Starter %, minutes, subs, fouls & cards',
                  '#a78bfa',
                  disciplineAndTimeRows
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* TAB 2: TRANSFERS HISTORY */}
      {!loading && !errorMsg && activeTab === 'transfers' && (
        <div
          style={{
            background: '#0b111a',
            border: '1px solid #182434',
            borderRadius: '16px',
            padding: '22px',
          }}
        >
          <div style={{ marginBottom: '16px' }}>
            <div style={{ fontSize: '16px', fontWeight: 800, color: '#ffffff' }}>
              {pt.transfersTitle} ({transfers.length})
            </div>
            <div style={{ fontSize: '12px', color: '#8f9cae' }}>
              {pt.transfersSub}
            </div>
          </div>

          {transfers.length === 0 ? (
            <div
              style={{
                padding: '32px',
                textAlign: 'center',
                color: '#8f9cae',
                fontSize: '13px',
              }}
            >
              {pt.noTransfers}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {transfers.map((tr, idx) => (
                <div
                  key={`${tr.date}-${idx}`}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '130px 1fr 40px 1fr 150px',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px 16px',
                    background: '#080e16',
                    border: '1px solid #15202e',
                    borderRadius: '12px',
                  }}
                >
                  <div
                    style={{
                      fontFamily: 'monospace',
                      fontSize: '12px',
                      color: '#cbd5e1',
                      fontWeight: 600,
                    }}
                  >
                    📅 {formatDateByLang(tr.date, language)}
                  </div>

                  {/* Team Out */}
                  <div
                    onClick={(e) =>
                      tr.teamOut.name &&
                      openTeamProfile(
                        {
                          teamId: tr.teamOut.id || undefined,
                          teamName: tr.teamOut.name,
                          teamLogo: tr.teamOut.logo || undefined,
                        },
                        e
                      )
                    }
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      cursor: tr.teamOut.name ? 'pointer' : 'default',
                    }}
                  >
                    {tr.teamOut.logo && (
                      <img
                        src={tr.teamOut.logo}
                        alt=""
                        style={{ width: '24px', height: '24px', objectFit: 'contain' }}
                      />
                    )}
                    <div>
                      <div style={{ fontSize: '10px', color: '#8f9cae' }}>{pt.fromClub}</div>
                      <div
                        style={{
                          fontSize: '13px',
                          fontWeight: 700,
                          color: '#ffffff',
                        }}
                      >
                        {tr.teamOut.name || '—'}
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      textAlign: 'center',
                      color: '#43f08a',
                      fontSize: '16px',
                      fontWeight: 800,
                    }}
                  >
                    →
                  </div>

                  {/* Team In */}
                  <div
                    onClick={(e) =>
                      tr.teamIn.name &&
                      openTeamProfile(
                        {
                          teamId: tr.teamIn.id || undefined,
                          teamName: tr.teamIn.name,
                          teamLogo: tr.teamIn.logo || undefined,
                        },
                        e
                      )
                    }
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      cursor: tr.teamIn.name ? 'pointer' : 'default',
                    }}
                  >
                    {tr.teamIn.logo && (
                      <img
                        src={tr.teamIn.logo}
                        alt=""
                        style={{ width: '24px', height: '24px', objectFit: 'contain' }}
                      />
                    )}
                    <div>
                      <div style={{ fontSize: '10px', color: '#8f9cae' }}>{pt.toClub}</div>
                      <div
                        style={{
                          fontSize: '13px',
                          fontWeight: 700,
                          color: '#43f08a',
                        }}
                      >
                        {tr.teamIn.name || '—'}
                      </div>
                    </div>
                  </div>

                  {/* Transfer Type / Fee */}
                  <div style={{ textAlign: 'right' }}>
                    <span
                      style={{
                        display: 'inline-block',
                        fontSize: '11px',
                        fontFamily: 'monospace',
                        fontWeight: 700,
                        padding: '4px 10px',
                        borderRadius: '6px',
                        background: 'rgba(67,240,138,0.12)',
                        color: '#43f08a',
                        border: '1px solid rgba(67,240,138,0.3)',
                      }}
                    >
                      {tr.type || pt.transferDefault}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: TROPHIES & HONOURS */}
      {!loading && !errorMsg && activeTab === 'trophies' && (
        <div
          style={{
            background: '#0b111a',
            border: '1px solid #182434',
            borderRadius: '16px',
            padding: '22px',
          }}
        >
          <div style={{ marginBottom: '16px' }}>
            <div style={{ fontSize: '16px', fontWeight: 800, color: '#ffffff' }}>
              {pt.trophiesTitle} ({trophies.length})
            </div>
            <div style={{ fontSize: '12px', color: '#8f9cae' }}>
              {pt.trophiesSub}
            </div>
          </div>

          {trophies.length === 0 ? (
            <div
              style={{
                padding: '32px',
                textAlign: 'center',
                color: '#8f9cae',
                fontSize: '13px',
              }}
            >
              {pt.noTrophies}
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                gap: '12px',
              }}
            >
              {trophies.map((tr, idx) => {
                const isWinner =
                  tr.place.toLowerCase().includes('winner') || tr.place.includes('1');
                return (
                  <div
                    key={`${tr.league}-${tr.season}-${idx}`}
                    style={{
                      background: isWinner
                        ? 'linear-gradient(135deg, rgba(245,158,11,0.12) 0%, #080e16 100%)'
                        : '#080e16',
                      border: `1px solid ${
                        isWinner ? 'rgba(245,158,11,0.38)' : '#15202e'
                      }`,
                      borderRadius: '12px',
                      padding: '14px 16px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ fontSize: '24px' }}>{isWinner ? '🏆' : '🥈'}</div>
                      <div>
                        <div
                          style={{
                            fontSize: '13px',
                            fontWeight: 800,
                            color: '#ffffff',
                          }}
                        >
                          {tr.league}
                        </div>
                        <div style={{ fontSize: '11px', color: '#8f9cae' }}>
                          {[tr.country, tr.season].filter(Boolean).join(' · ')}
                        </div>
                      </div>
                    </div>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 800,
                        padding: '3px 8px',
                        borderRadius: '6px',
                        background: isWinner
                          ? 'rgba(245,158,11,0.2)'
                          : 'rgba(255,255,255,0.06)',
                        color: isWinner ? '#fbbf24' : '#cbd5e1',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {isWinner ? pt.championBadge : tr.place}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: SIDELINED / INJURIES HISTORY */}
      {!loading && !errorMsg && activeTab === 'sidelined' && (
        <div
          style={{
            background: '#0b111a',
            border: '1px solid #182434',
            borderRadius: '16px',
            padding: '22px',
          }}
        >
          <div style={{ marginBottom: '16px' }}>
            <div style={{ fontSize: '16px', fontWeight: 800, color: '#ffffff' }}>
              {pt.sidelinedTitle} ({sidelined.length})
            </div>
            <div style={{ fontSize: '12px', color: '#8f9cae' }}>
              {pt.sidelinedSub}
            </div>
          </div>

          {sidelined.length === 0 ? (
            <div
              style={{
                padding: '32px',
                textAlign: 'center',
                color: '#8f9cae',
                fontSize: '13px',
              }}
            >
              {pt.noSidelined}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {sidelined.map((sd, idx) => (
                <div
                  key={`${sd.start}-${idx}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '12px',
                    padding: '12px 16px',
                    background: '#080e16',
                    border: '1px solid #15202e',
                    borderRadius: '12px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '18px' }}>🏥</span>
                    <div>
                      <div
                        style={{
                          fontSize: '13px',
                          fontWeight: 700,
                          color: '#ffffff',
                        }}
                      >
                        {sd.type}
                      </div>
                      <div style={{ fontSize: '11px', color: '#8f9cae' }}>
                        {pt.officialAbsence}
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      fontFamily: 'monospace',
                      fontSize: '12px',
                      color: '#cbd5e1',
                    }}
                  >
                    <span>
                      {pt.fromDate} <strong style={{ color: '#ffffff' }}>{formatDateByLang(sd.start, language)}</strong>
                    </span>
                    <span>→</span>
                    <span>
                      {pt.toDate}{' '}
                      <strong style={{ color: '#ffffff' }}>
                        {sd.end ? formatDateByLang(sd.end, language) : pt.activeInjury}
                      </strong>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
