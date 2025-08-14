import axios, { AxiosInstance, AxiosResponse } from 'axios';

// API base configuration
const API_BASE_URL = __DEV__ 
  ? 'http://localhost:8080' 
  : 'https://api.gridpulse.pro';

// Create axios instance
const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
apiClient.interceptors.request.use(
  (config) => {
    // Add auth token if available
    // const token = await getAuthToken();
    // if (token) {
    //   config.headers.Authorization = `Bearer ${token}`;
    // }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    return response;
  },
  (error) => {
    // Handle common errors
    if (error.response?.status === 401) {
      // Handle unauthorized
      // await logout();
    } else if (error.response?.status === 429) {
      // Handle rate limiting
      console.warn('Rate limited by API');
    }
    return Promise.reject(error);
  }
);

// API endpoints
export const API_ENDPOINTS = {
  // Series
  SERIES: {
    LIVE: '/v1/series/live',
    DETAILS: (id: string) => `/v1/series/${id}`,
    ENRICHED: (id: string) => `/v1/series/${id}/enriched`,
  },
  
  // Tournaments
  TOURNAMENTS: {
    DETAILS: (id: string) => `/v1/tournaments/${id}`,
    INTELLIGENCE: (id: string) => `/v1/tournaments/${id}/intelligence`,
  },
  
  // Players
  PLAYERS: {
    PROFILE: (id: string) => `/v1/players/${id}/profile`,
  },
  
  // Analytics
  ANALYTICS: {
    HEALTH: '/v1/analytics/health',
    RATE_LIMITS: '/v1/analytics/rate-limits',
  },
  
  // Analysis
  ANALYSIS: {
    SERIES: (id: string) => `/v1/analysis/series/${id}`,
    REPORT: (id: string) => `/v1/analysis/series/${id}/report`,
  },
  
  // WebSocket
  WEBSOCKET: '/v1/rt/connect',
};

// API service class
export class ApiService {
  // Series endpoints
  static async getLiveSeries(limit?: number) {
    const params = limit ? { limit } : {};
    const response = await apiClient.get(API_ENDPOINTS.SERIES.LIVE, { params });
    return response.data;
  }

  static async getSeriesDetails(seriesId: string) {
    const response = await apiClient.get(API_ENDPOINTS.SERIES.DETAILS(seriesId));
    return response.data;
  }

  static async getEnrichedSeriesData(seriesId: string) {
    const response = await apiClient.get(API_ENDPOINTS.SERIES.ENRICHED(seriesId));
    return response.data;
  }

  // Tournament endpoints
  static async getTournaments() {
    const response = await apiClient.get('/v1/tournaments');
    return response.data;
  }

  static async getTournamentDetails(tournamentId: string) {
    const response = await apiClient.get(API_ENDPOINTS.TOURNAMENTS.DETAILS(tournamentId));
    return response.data;
  }

  static async getTournamentIntelligence(tournamentId: string) {
    const response = await apiClient.get(API_ENDPOINTS.TOURNAMENTS.INTELLIGENCE(tournamentId));
    return response.data;
  }

  // Player endpoints
  static async getPlayerProfile(playerId: string) {
    const response = await apiClient.get(API_ENDPOINTS.PLAYERS.PROFILE(playerId));
    return response.data;
  }

  // Analytics endpoints
  static async getHealthStatus() {
    const response = await apiClient.get(API_ENDPOINTS.ANALYTICS.HEALTH);
    return response.data;
  }

  static async getRateLimitInfo() {
    const response = await apiClient.get(API_ENDPOINTS.ANALYTICS.RATE_LIMITS);
    return response.data;
  }

  // Analysis endpoints
  static async analyzeSeries(seriesId: string) {
    const response = await apiClient.post(API_ENDPOINTS.ANALYSIS.SERIES(seriesId));
    return response.data;
  }

  static async getSeriesReport(seriesId: string) {
    const response = await apiClient.get(API_ENDPOINTS.ANALYSIS.REPORT(seriesId));
    return response.data;
  }
}

// Export the axios instance for custom requests
export { apiClient };

// Export default API service
export default ApiService;
