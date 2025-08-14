// Series and Match Types
export interface Series {
  id: string;
  tournamentId: string;
  tournamentName: string;
  status: 'upcoming' | 'live' | 'completed' | 'cancelled';
  startTime: string;
  endTime?: string;
  teams: Team[];
  games: Game[];
  score: {
    team1: number;
    team2: number;
  };
  format: string;
  title: string;
}

export interface Game {
  id: string;
  status: 'upcoming' | 'live' | 'completed';
  startTime: string;
  endTime?: string;
  map?: string;
  score: {
    team1: number;
    team2: number;
  };
  events: GameEvent[];
}

export interface GameEvent {
  id: string;
  type: string;
  timestamp: string;
  data: any;
}

export interface Team {
  id: string;
  name: string;
  tag: string;
  logo?: string;
  players: Player[];
}

export interface Player {
  id: string;
  name: string;
  nickname: string;
  role?: string;
  country?: string;
  photo?: string;
  stats: PlayerStats;
}

export interface PlayerStats {
  kills: number;
  deaths: number;
  assists: number;
  kda: number;
  winRate: number;
  matchesPlayed: number;
}

// Tournament Types
export interface Tournament {
  id: string;
  name: string;
  status: 'upcoming' | 'ongoing' | 'completed';
  startDate: string;
  endDate: string;
  prizePool?: string;
  format: string;
  participants: number;
  series: Series[];
  standings: TournamentStanding[];
}

export interface TournamentStanding {
  position: number;
  team: Team;
  points: number;
  wins: number;
  losses: number;
  gamesWon: number;
  gamesLost: number;
}

// Analytics Types
export interface AnalyticsData {
  seriesId: string;
  insights: Insight[];
  trends: Trend[];
  predictions: Prediction[];
  performanceMetrics: PerformanceMetrics;
}

export interface Insight {
  id: string;
  type: 'performance' | 'strategy' | 'trend' | 'prediction';
  title: string;
  description: string;
  confidence: number;
  data: any;
}

export interface Trend {
  metric: string;
  direction: 'up' | 'down' | 'stable';
  value: number;
  period: string;
  significance: number;
}

export interface Prediction {
  type: string;
  probability: number;
  confidence: number;
  reasoning: string;
  timestamp: string;
}

export interface PerformanceMetrics {
  team1: TeamMetrics;
  team2: TeamMetrics;
  comparison: ComparisonMetrics;
}

export interface TeamMetrics {
  teamId: string;
  averageKills: number;
  averageDeaths: number;
  averageAssists: number;
  winRate: number;
  mapWinRate: Record<string, number>;
  recentForm: 'win' | 'loss'[];
}

export interface ComparisonMetrics {
  advantage: 'team1' | 'team2' | 'even';
  confidence: number;
  keyFactors: string[];
}

// API Response Types
export interface ApiResponse<T> {
  data: T;
  message?: string;
  timestamp: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Navigation Types
export type RootStackParamList = {
  LiveMatches: undefined;
  SeriesDetails: { seriesId: string };
  Tournaments: undefined;
  TournamentDetails: { tournamentId: string };
  Players: undefined;
  PlayerProfile: { playerId: string };
  Analytics: undefined;
  Settings: undefined;
};

// WebSocket Types
export interface WebSocketMessage {
  type: string;
  data: any;
  timestamp: string;
}

// UI Component Types
export interface LoadingState {
  isLoading: boolean;
  error?: string;
  retry?: () => void;
}

export interface RefreshState {
  isRefreshing: boolean;
  lastRefresh: string;
}

// Filter and Search Types
export interface SeriesFilter {
  status?: string[];
  tournament?: string[];
  team?: string[];
  dateRange?: {
    start: string;
    end: string;
  };
}

export interface SearchQuery {
  query: string;
  type: 'series' | 'tournament' | 'player' | 'team';
  filters?: SeriesFilter;
}

// Export Types
export interface ExportFormat {
  type: 'pdf' | 'csv' | 'excel';
  data: any;
  filename: string;
}

// Error Types
export interface ApiError {
  code: string;
  message: string;
  details?: any;
}

// Offline Types
export interface OfflineAction {
  type: 'create' | 'update' | 'delete';
  endpoint: string;
  data: any;
  timestamp: string;
  retryCount: number;
}

// Notification Types
export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  action?: {
    type: string;
    data: any;
  };
}
