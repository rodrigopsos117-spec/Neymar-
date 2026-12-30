export type Position =
  | 'GR'
  | 'DC'
  | 'LD'
  | 'LE'
  | 'MD'
  | 'MC'
  | 'MO'
  | 'ED'
  | 'EE'
  | 'PL';

export type PositionGroup = 'GR' | 'DEF' | 'MED' | 'AVA';

export type PreferredFoot = 'Direito' | 'Esquerdo' | 'Ambidestro';

export type TacticalSystem =
  | '4-3-3 Posicional'
  | '4-2-3-1 Transição'
  | '4-4-2 Bloco Médio'
  | '3-5-2 Pressão Alta'
  | '4-1-4-1 Equilibrado';

export type SquadRole =
  | 'Titular Indiscutível'
  | 'Titular'
  | 'Rotação'
  | 'Banco / Suplente'
  | 'Jovem da Formação'
  | 'Dispensável';

export type ReputationLevel =
  | 'Local'
  | 'Regional'
  | 'Nacional'
  | 'Internacional'
  | 'Referência Europeia';

export type DivisionId = 'primeira' | 'segunda';

export interface PlayerAttributes {
  // Técnicos (1..99 with decimal progress tracked separately)
  finalizacao: number;
  passe: number;
  controloBola: number;
  drible: number;
  cruzamento: number;
  desarme: number;
  marcacao: number;
  cabecamento: number;
  // Físicos
  velocidade: number;
  aceleracao: number;
  resistencia: number;
  forca: number;
  agilidade: number;
  // Táticos / Mentais
  posicionamento: number;
  visaoJogo: number;
  decisoes: number;
  compostura: number;
  trabalhoEquipa: number;
  lideranca: number;
  // Guarda-redes (relevante sobretudo para GR)
  reflexos: number;
  jogoMaos: number;
}

export type TrainingFocus =
  | 'Equilibrado'
  | 'Técnico'
  | 'Físico'
  | 'Tático'
  | 'Mental'
  | 'Especialização'
  | 'Recuperação';

export type TrainingIntensity = 'Leve' | 'Normal' | 'Alta' | 'Extra';

export type TrainingBehavior =
  | 'Exemplar'
  | 'Profissional'
  | 'Descontraído'
  | 'Conflituoso';

export interface TrainingPlan {
  focus: TrainingFocus;
  intensity: TrainingIntensity;
  behavior: TrainingBehavior;
}

export interface Injury {
  type: string;
  severity: 'Ligeira' | 'Moderada' | 'Grave';
  daysRemaining: number;
  totalDays: number;
  occurredOn: string;
}

export interface RelationshipMetrics {
  treinador: number; // 0..100
  plantel: number;
  direcao: number;
  adeptos: number;
  empresario: number;
}

export interface Contract {
  clubId: string;
  weeklyWage: number; // € / semana
  goalBonus: number;
  appearanceBonus: number;
  releaseClause: number;
  startSeason: string;
  endSeasonYear: number; // ex: 2028 (termina em Jun 2028)
  monthsRemaining: number;
  promisedRole: SquadRole;
  isLoan: boolean;
  parentClubId?: string;
}

export interface Agent {
  id: string;
  name: string;
  agency: string;
  style: 'Desportivo' | 'Financeiro' | 'Influente' | 'Discreto';
  commissionRate: number; // 0.05..0.12
  network: number; // 1..100
  trust: number; // 1..100
  description: string;
}

export interface SeasonPlayerStats {
  season: string;
  clubId: string;
  clubName: string;
  divisionName: string;
  appearances: number;
  starts: number;
  benchUnused: number;
  minutes: number;
  goals: number;
  assists: number;
  xg: number;
  shots: number;
  shotsOnTarget: number;
  passesAttempted: number;
  passesCompleted: number;
  tacklesWon: number;
  tacklesAttempted: number;
  yellowCards: number;
  redCards: number;
  cleanSheets: number;
  ratingSum: number;
  ratedGames: number;
}

export interface PersonalGoal {
  id: string;
  label: string;
  target: number;
  current: number;
  category: 'Jogos' | 'Golos' | 'Assistências' | 'Nota' | 'Estatuto';
  completed: boolean;
}

export interface UserPlayer {
  id: string;
  name: string;
  age: number;
  birthYear: number;
  nationality: string;
  position: Position;
  preferredFoot: PreferredFoot;
  heightCm: number;
  weightKg: number;
  personality:
    | 'Ambicioso'
    | 'Trabalhador'
    | 'Sereno'
    | 'Competitivo'
    | 'Individualista'
    | 'Leal';
  clubId: string;
  squadNumber: number;
  overall: number;
  potentialCap: number; // real ceiling, unknown exactly to user in UI (shown as qualitative scout range)
  attributes: PlayerAttributes;
  attributeProgress: Partial<Record<keyof PlayerAttributes, number>>;
  condition: number; // 0..100 (energia física disponível)
  fatigue: number; // 0..100 (fadiga acumulada)
  sharpness: number; // 0..100 (ritmo competitivo)
  morale: number; // 0..100
  confidence: number; // 0..100
  reputation: number; // 0..100
  currentRole: SquadRole;
  marketValue: number;
  injury: Injury | null;
  injuryHistory: Injury[];
  yellowAccumulated: number;
  suspendedMatches: number;
  relationships: RelationshipMetrics;
  recentRatings: number[]; // last 5 match ratings
  trainingPlan: TrainingPlan;
  contract: Contract;
  agentId: string;
  bankBalance: number;
  totalCareerEarnings: number;
  transferListed: boolean;
  loanListed: boolean;
  personalGoals: PersonalGoal[];
  seasonStats: SeasonPlayerStats;
  careerHistory: SeasonPlayerStats[];
  trophies: { season: string; title: string; clubName: string }[];
  milestones: { date: string; text: string; type: 'carreira' | 'clube' | 'lesao' | 'mercado' | 'titulo' }[];
}

export interface SquadPlayer {
  id: string;
  name: string;
  age: number;
  nationality: string;
  position: Position;
  overall: number;
  potential: number;
  form: number; // 0..100
  condition: number; // 0..100
  morale: number; // 0..100
  role: SquadRole;
  wage: number;
  marketValue: number;
  contractMonths: number;
  goals: number;
  assists: number;
  appearances: number;
  ratingSum: number;
  injuredDays: number;
}

export interface Manager {
  id: string;
  name: string;
  nationality: string;
  age: number;
  system: TacticalSystem;
  style:
    | 'Posse e Construção'
    | 'Transição Rápida'
    | 'Pressão Alta'
    | 'Solidez Defensiva'
    | 'Valorização da Formação';
  youthPreference: number; // 0..100
  patience: number; // 0..100
  strictness: number; // 0..100
  jobSecurity: number; // 0..100
  reputation: number; // 0..100
}

export interface Club {
  id: string;
  name: string;
  shortName: string;
  city: string;
  division: DivisionId;
  stadium: string;
  capacity: number;
  primaryColor: string;
  secondaryColor: string;
  reputation: number; // 25..92
  objective:
    | 'Título'
    | 'Competições Europeias'
    | 'Meio da Tabela'
    | 'Manutenção'
    | 'Subida de Divisão';
  budget: number; // €
  wageBudgetWeekly: number; // €
  facilities: number; // 1..100 (treino)
  manager: Manager;
  squad: SquadPlayer[];
  form: ('V' | 'E' | 'D')[];
  fanPatience: number; // 0..100
  crestStyle: 'shield' | 'diamond' | 'circle' | 'banner';
}

export interface StandingRow {
  clubId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  gd: number;
  points: number;
  form: ('V' | 'E' | 'D')[];
}

export interface MatchEvent {
  minute: number;
  type:
    | 'golo'
    | 'golo_anulado'
    | 'remate'
    | 'defesa'
    | 'amarelo'
    | 'vermelho'
    | 'lesao'
    | 'substituicao'
    | 'oportunidade'
    | 'momento_chave'
    | 'inicio'
    | 'intervalo'
    | 'fim';
  clubId: string;
  playerName: string;
  assistName?: string;
  description: string;
  isUserInvolved?: boolean;
}

export interface MatchStats {
  possessionHome: number;
  shotsHome: number;
  shotsAway: number;
  onTargetHome: number;
  onTargetAway: number;
  xgHome: number;
  xgAway: number;
  foulsHome: number;
  foulsAway: number;
  yellowHome: number;
  yellowAway: number;
  redHome: number;
  redAway: number;
  cornersHome: number;
  cornersAway: number;
}

export interface Fixture {
  id: string;
  competition: 'Primeira Divisão' | 'Segunda Divisão' | 'Taça Nacional';
  division?: DivisionId;
  round: number;
  date: string; // ISO YYYY-MM-DD
  homeClubId: string;
  awayClubId: string;
  played: boolean;
  homeGoals?: number;
  awayGoals?: number;
  events?: MatchEvent[];
  stats?: MatchStats;
  userRating?: number;
  userMinutes?: number;
  userGoals?: number;
  userAssists?: number;
  userStarted?: boolean;
}

export interface DecisionOption {
  id: string;
  label: string;
  description: string;
  tone: 'profissional' | 'ambicioso' | 'cauteloso' | 'confronto' | 'leal';
}

export interface PendingDecision {
  id: string;
  type:
    | 'media'
    | 'treinador'
    | 'colega'
    | 'contrato'
    | 'transferencia'
    | 'lesao'
    | 'empresario'
    | 'objetivo';
  title: string;
  source: string;
  date: string;
  context: string;
  urgent: boolean;
  options: DecisionOption[];
  relatedOfferId?: string;
}

export interface TransferOffer {
  id: string;
  clubId: string;
  type: 'Transferência' | 'Empréstimo' | 'Pré-Contrato';
  fee: number;
  weeklyWage: number;
  goalBonus: number;
  contractYears: number;
  promisedRole: SquadRole;
  releaseClause: number;
  expiresInDays: number;
  createdDate: string;
  reason: string;
  status: 'Pendente' | 'Aceite' | 'Recusada' | 'Expirada';
}

export interface MarketTransferRecord {
  id: string;
  date: string;
  playerName: string;
  position: Position;
  age: number;
  fromClubName: string;
  toClubName: string;
  fee: number;
  type: 'Definitiva' | 'Empréstimo' | 'Livre';
}

export interface NewsItem {
  id: string;
  date: string;
  category: 'Liga' | 'Clube' | 'Jogador' | 'Mercado' | 'Crise';
  headline: string;
  body: string;
  clubId?: string;
  importance: 'baixa' | 'media' | 'alta';
}

export interface MatchKeyMoment {
  id: string;
  minute: number;
  zone: 'defesa' | 'meio' | 'ataque' | 'area';
  title: string;
  description: string;
  choices: {
    id: string;
    label: string;
    riskLabel: 'Baixo' | 'Médio' | 'Alto';
    attributeHint: string;
    energyCost: number;
    kind:
      | 'passe_seguro'
      | 'passe_rutura'
      | 'remate_colocado'
      | 'remate_forca'
      | 'drible'
      | 'pressao'
      | 'conter'
      | 'falta_tatica'
      | 'cruzamento'
      | 'entrada_decisiva'
      | 'despejo'
      | 'reposicao_rapida'
      | 'gerir_energia';
  }[];
}

export interface LiveMatchState {
  fixtureId: string;
  competition: Fixture['competition'];
  round: number;
  homeClubId: string;
  awayClubId: string;
  userClubId: string;
  isHome: boolean;
  minute: number;
  phase: 'pre_jogo' | 'em_curso' | 'decisao' | 'intervalo' | 'terminado';
  homeGoals: number;
  awayGoals: number;
  ballZone: number; // 0 (home goal) .. 100 (away goal)
  momentum: number; // -50 (away) .. +50 (home)
  events: MatchEvent[];
  stats: MatchStats;
  userStatus: 'Titular' | 'Suplente' | 'Entrou' | 'Substituído' | 'Não Convocado' | 'Lesionado';
  userEnergy: number; // 0..100
  userMinutesPlayed: number;
  userRating: number; // 1..10
  userGoals: number;
  userAssists: number;
  userShots: number;
  userOnTarget: number;
  userXg: number;
  userPassesAttempted: number;
  userPassesCompleted: number;
  userTacklesWon: number;
  userTacklesAttempted: number;
  userYellows: number;
  userRed: boolean;
  userInjured: Injury | null;
  pendingMoment: MatchKeyMoment | null;
  lastActionFeedback: string | null;
  managerNote?: string;
  mediaHeadline?: string;
  speed: 1 | 2 | 4;
  autoPausedForHalfTime: boolean;
  tacticalPosture: 'Equilibrada' | 'Ofensiva' | 'Defensiva';
}

export interface SeasonArchive {
  season: string;
  primeiraChampion: string;
  segundaChampion: string;
  cupWinner: string;
  topScorer: { name: string; clubName: string; goals: number };
  userClubName: string;
  userPositionFinish: number;
  userAppearances: number;
  userGoals: number;
  userAssists: number;
  userAvgRating: number;
}

export interface CareerState {
  version: number;
  seed: number;
  rngState: number;
  currentDate: string; // YYYY-MM-DD
  seasonLabel: string; // ex: "2026/27"
  seasonStartYear: number;
  weekNumber: number;
  transferWindow: 'Verão' | 'Inverno' | 'Fechado';
  player: UserPlayer;
  clubs: Club[];
  agents: Agent[];
  fixtures: Fixture[];
  standings: Record<DivisionId, StandingRow[]>;
  pendingDecisions: PendingDecision[];
  offers: TransferOffer[];
  transferHistory: MarketTransferRecord[];
  news: NewsItem[];
  seasonArchives: SeasonArchive[];
  liveMatch: LiveMatchState | null;
  lastSavedAt: string;
  muted: boolean;
  totalDaysSimulated: number;
}

export type ActiveTab =
  | 'painel'
  | 'perfil'
  | 'plantel'
  | 'calendario'
  | 'estatisticas'
  | 'treinos'
  | 'mercado'
  | 'contratos'
  | 'noticias'
  | 'classificacoes'
  | 'historico';

export interface DiagnosticResult {
  name: string;
  passed: boolean;
  detail: string;
}

export interface PlayerCreationInput {
  name: string;
  age: number;
  nationality: string;
  position: Position;
  preferredFoot: PreferredFoot;
  startingProfile: 'Formação Local' | 'Segunda Divisão' | 'Aposta de Meio de Tabela';
}
