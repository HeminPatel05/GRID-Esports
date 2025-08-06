package core

import (
	"context"
	"fmt"
	"time"

	"github.com/gridpulse/api/internal/cache"
	"github.com/gridpulse/api/internal/grid"
	"github.com/gridpulse/api/internal/grid/central"
	"github.com/gridpulse/api/internal/grid/stats"
	"github.com/gridpulse/api/internal/repo"
	"github.com/rs/zerolog"
)

// Services contains all core business logic services
type Services struct {
	// Data access
	db    *repo.DB
	cache *cache.Redis

	// External APIs
	grid *grid.PlatformClient

	// Business logic
	analytics *AnalyticsEngine

	// Logging
	logger zerolog.Logger
}

// NewServices creates a new services instance
func NewServices(db *repo.DB, cache *cache.Redis, grid *grid.PlatformClient, analytics *AnalyticsEngine, logger zerolog.Logger) *Services {
	return &Services{
		db:        db,
		cache:     cache,
		grid:      grid,
		analytics: analytics,
		logger:    logger,
	}
}

// SeriesService handles series-related operations
func (s *Services) SeriesService() *SeriesService {
	return NewSeriesService(s.db, s.cache, s.grid, s.analytics, s.logger)
}

// TournamentService handles tournament-related operations
func (s *Services) TournamentService() *TournamentService {
	return NewTournamentService(s.db, s.cache, s.grid, s.analytics, s.logger)
}

// PlayerService handles player-related operations
func (s *Services) PlayerService() *PlayerService {
	return NewPlayerService(s.db, s.cache, s.grid, s.analytics, s.logger)
}

// AnalyticsService handles analytics operations
func (s *Services) AnalyticsService() *AnalyticsService {
	return NewAnalyticsService(s.db, s.cache, s.grid, s.analytics, s.logger)
}

// FileAnalysisService handles post-game file analysis
func (s *Services) FileAnalysisService() *FileAnalysisService {
	return NewFileAnalysisService(s.db, s.cache, s.grid, s.analytics, s.logger)
}

// HealthCheck performs health checks on all services
func (s *Services) HealthCheck(ctx context.Context) map[string]error {
	results := make(map[string]error)

	// Check database
	if err := s.db.HealthCheck(ctx); err != nil {
		results["database"] = err
	}

	// Check Redis
	if err := s.cache.HealthCheck(ctx); err != nil {
		results["redis"] = err
	}

	// Check GRID APIs
	if gridErrors := s.grid.HealthCheck(ctx); len(gridErrors) > 0 {
		for service, err := range gridErrors {
			results[fmt.Sprintf("grid_%s", service)] = err
		}
	}

	return results
}

// GetRateLimitInfo returns rate limit information for all services
func (s *Services) GetRateLimitInfo() map[string]interface{} {
	rateInfo := s.grid.GetRateLimitInfo()
	result := make(map[string]interface{})
	for k, v := range rateInfo {
		result[k] = v
	}
	return result
}

// SeriesService handles series-related business logic
type SeriesService struct {
	db        *repo.DB
	cache     *cache.Redis
	grid      *grid.PlatformClient
	analytics *AnalyticsEngine
	logger    zerolog.Logger
}

// NewSeriesService creates a new series service
func NewSeriesService(db *repo.DB, cache *cache.Redis, grid *grid.PlatformClient, analytics *AnalyticsEngine, logger zerolog.Logger) *SeriesService {
	return &SeriesService{
		db:        db,
		cache:     cache,
		grid:      grid,
		analytics: analytics,
		logger:    logger,
	}
}

// GetLiveSeries retrieves live series with caching
func (s *SeriesService) GetLiveSeries(ctx context.Context) (*central.LiveMatchesResponse, error) {
	// Try cache first
	cacheKey := cache.SeriesListKey("")
	var cachedResponse central.LiveMatchesResponse
	if err := s.cache.Get(ctx, cacheKey, &cachedResponse); err == nil {
		s.logger.Debug().Msg("Returning live series from cache")
		return &cachedResponse, nil
	}

	// Fetch from GRID API
	response, err := s.grid.CentralData().GetLiveMatches(ctx)
	if err != nil {
		return nil, fmt.Errorf("failed to get live matches: %w", err)
	}

	// Cache response
	if err := s.cache.Set(ctx, cacheKey, response, 2*time.Minute); err != nil {
		s.logger.Warn().Err(err).Msg("Failed to cache live series")
	}

	return response, nil
}

// GetSeriesDetails retrieves detailed series information
func (s *SeriesService) GetSeriesDetails(ctx context.Context, seriesID string) (*central.Series, error) {
	// Try cache first
	cacheKey := fmt.Sprintf("series:details:%s", seriesID)
	var cachedSeries central.Series
	if err := s.cache.Get(ctx, cacheKey, &cachedSeries); err == nil {
		s.logger.Debug().Str("series_id", seriesID).Msg("Returning series details from cache")
		return &cachedSeries, nil
	}

	// Fetch from GRID API
	series, err := s.grid.CentralData().GetSeries(ctx, seriesID)
	if err != nil {
		return nil, fmt.Errorf("failed to get series details: %w", err)
	}

	// Cache response
	if err := s.cache.Set(ctx, cacheKey, series, 5*time.Minute); err != nil {
		s.logger.Warn().Err(err).Msg("Failed to cache series details")
	}

	return series, nil
}

// GetEnrichedSeriesData retrieves enriched series data with historical context
func (s *SeriesService) GetEnrichedSeriesData(ctx context.Context, seriesID string) (*EnrichedSeriesData, error) {
	// Get basic series information
	series, err := s.GetSeriesDetails(ctx, seriesID)
	if err != nil {
		return nil, fmt.Errorf("failed to get series details: %w", err)
	}

	// Get current series state
	seriesState, err := s.grid.SeriesState().GetSeriesState(ctx, seriesID)
	if err != nil {
		return nil, fmt.Errorf("failed to get series state: %w", err)
	}

	// Get head-to-head statistics if we have team IDs
	var headToHead *stats.HeadToHeadStats
	if len(series.Teams) >= 2 {
		teamAID := series.Teams[0].BaseInfo.ID
		teamBID := series.Teams[1].BaseInfo.ID

		headToHead, err = s.grid.Stats().GetHeadToHeadStats(ctx, teamAID, teamBID)
		if err != nil {
			s.logger.Warn().Err(err).Msg("Failed to get head-to-head stats")
		}
	}

	// Get map statistics if available
	var mapStats *stats.MapStats
	if len(seriesState.Games) > 0 {
		mapName := seriesState.Games[0].Map.Name
		mapStats, err = s.grid.Stats().GetMapStats(ctx, mapName, stats.MapStatsFilter{})
		if err != nil {
			s.logger.Warn().Err(err).Msg("Failed to get map statistics")
		}
	}

	// Generate insights
	insights := s.analytics.GenerateInsights(seriesState, headToHead)

	return &EnrichedSeriesData{
		Series:      series,
		SeriesState: seriesState,
		HeadToHead:  headToHead,
		MapStats:    mapStats,
		Insights:    insights,
		LastUpdated: time.Now(),
	}, nil
}

// TournamentService handles tournament-related business logic
type TournamentService struct {
	db        *repo.DB
	cache     *cache.Redis
	grid      *grid.PlatformClient
	analytics *AnalyticsEngine
	logger    zerolog.Logger
}

// NewTournamentService creates a new tournament service
func NewTournamentService(db *repo.DB, cache *cache.Redis, grid *grid.PlatformClient, analytics *AnalyticsEngine, logger zerolog.Logger) *TournamentService {
	return &TournamentService{
		db:        db,
		cache:     cache,
		grid:      grid,
		analytics: analytics,
		logger:    logger,
	}
}

// GetTournamentIntelligence retrieves comprehensive tournament information
func (s *TournamentService) GetTournamentIntelligence(ctx context.Context, tournamentID string) (*TournamentIntelligence, error) {
	// Try cache first
	cacheKey := cache.TournamentKey(tournamentID)
	var cachedIntelligence TournamentIntelligence
	if err := s.cache.Get(ctx, cacheKey, &cachedIntelligence); err == nil {
		s.logger.Debug().Str("tournament_id", tournamentID).Msg("Returning tournament intelligence from cache")
		return &cachedIntelligence, nil
	}

	// Get tournament metadata
	tournament, err := s.grid.CentralData().GetTournament(ctx, tournamentID)
	if err != nil {
		return nil, fmt.Errorf("failed to get tournament: %w", err)
	}

	// Get tournament statistics
	// Note: This would require additional GRID API calls to get all series in tournament
	// For now, we'll return basic tournament info
	intelligence := &TournamentIntelligence{
		Tournament:  tournament,
		LastUpdated: time.Now(),
	}

	// Cache response
	if err := s.cache.Set(ctx, cacheKey, intelligence, 6*time.Hour); err != nil {
		s.logger.Warn().Err(err).Msg("Failed to cache tournament intelligence")
	}

	return intelligence, nil
}

// PlayerService handles player-related business logic
type PlayerService struct {
	db        *repo.DB
	cache     *cache.Redis
	grid      *grid.PlatformClient
	analytics *AnalyticsEngine
	logger    zerolog.Logger
}

// NewPlayerService creates a new player service
func NewPlayerService(db *repo.DB, cache *cache.Redis, grid *grid.PlatformClient, analytics *AnalyticsEngine, logger zerolog.Logger) *PlayerService {
	return &PlayerService{
		db:        db,
		cache:     cache,
		grid:      grid,
		analytics: analytics,
		logger:    logger,
	}
}

// GetPlayerProfile retrieves comprehensive player information
func (s *PlayerService) GetPlayerProfile(ctx context.Context, playerID string) (*PlayerProfile, error) {
	// Try cache first
	cacheKey := cache.PlayerRecentKey(playerID)
	var cachedProfile PlayerProfile
	if err := s.cache.Get(ctx, cacheKey, &cachedProfile); err == nil {
		s.logger.Debug().Str("player_id", playerID).Msg("Returning player profile from cache")
		return &cachedProfile, nil
	}

	// Get basic player info
	player, err := s.grid.CentralData().GetPlayer(ctx, playerID)
	if err != nil {
		return nil, fmt.Errorf("failed to get player: %w", err)
	}

	// Get player statistics
	stats, err := s.grid.Stats().GetPlayerStats(ctx, playerID, grid.PlayerStatsFilter{})
	if err != nil {
		s.logger.Warn().Err(err).Msg("Failed to get player statistics")
	}

	profile := &PlayerProfile{
		Player:      player,
		Statistics:  stats,
		LastUpdated: time.Now(),
	}

	// Cache response
	if err := s.cache.Set(ctx, cacheKey, profile, 10*time.Minute); err != nil {
		s.logger.Warn().Err(err).Msg("Failed to cache player profile")
	}

	return profile, nil
}

// AnalyticsService handles analytics operations
type AnalyticsService struct {
	db        *repo.DB
	cache     *cache.Redis
	grid      *grid.PlatformClient
	analytics *AnalyticsEngine
	logger    zerolog.Logger
}

// NewAnalyticsService creates a new analytics service
func NewAnalyticsService(db *repo.DB, cache *cache.Redis, grid *grid.PlatformClient, analytics *AnalyticsEngine, logger zerolog.Logger) *AnalyticsService {
	return &AnalyticsService{
		db:        db,
		cache:     cache,
		grid:      grid,
		analytics: analytics,
		logger:    logger,
	}
}

// FileAnalysisService handles post-game file analysis
type FileAnalysisService struct {
	db        *repo.DB
	cache     *cache.Redis
	grid      *grid.PlatformClient
	analytics *AnalyticsEngine
	logger    zerolog.Logger
}

// NewFileAnalysisService creates a new file analysis service
func NewFileAnalysisService(db *repo.DB, cache *cache.Redis, grid *grid.PlatformClient, analytics *AnalyticsEngine, logger zerolog.Logger) *FileAnalysisService {
	return &FileAnalysisService{
		db:        db,
		cache:     cache,
		grid:      grid,
		analytics: analytics,
		logger:    logger,
	}
}

// Data models
type EnrichedSeriesData struct {
	Series      *grid.Series          `json:"series"`
	SeriesState *grid.SeriesState     `json:"seriesState"`
	HeadToHead  *grid.HeadToHeadStats `json:"headToHead,omitempty"`
	MapStats    *grid.MapStats        `json:"mapStats,omitempty"`
	Insights    []Insight             `json:"insights"`
	LastUpdated time.Time             `json:"lastUpdated"`
}

type TournamentIntelligence struct {
	Tournament  *grid.Tournament `json:"tournament"`
	LastUpdated time.Time        `json:"lastUpdated"`
}

type PlayerProfile struct {
	Player      *grid.Player      `json:"player"`
	Statistics  *grid.PlayerStats `json:"statistics,omitempty"`
	LastUpdated time.Time         `json:"lastUpdated"`
}

type Insight struct {
	Type       string                 `json:"type"`
	Text       string                 `json:"text"`
	Confidence float64                `json:"confidence"`
	Data       map[string]interface{} `json:"data,omitempty"`
}
