package grid

import (
	"context"
	"fmt"
	"sync"
	"time"

	"github.com/gridpulse/api/internal/conf"
	"github.com/gridpulse/api/internal/grid/central"
	"github.com/gridpulse/api/internal/grid/events"
	"github.com/gridpulse/api/internal/grid/files"
	"github.com/gridpulse/api/internal/grid/state"
	"github.com/gridpulse/api/internal/grid/stats"
	"github.com/gridpulse/api/internal/rate"
	"github.com/rs/zerolog"
)

// PlatformClient integrates all five GRID APIs
type PlatformClient struct {
	// 1. Central Data - Query API (Static data: teams, tournaments, schedules)
	centralData *central.Client
	
	// 2. Live Data Feed - Series State API (Current match states)
	seriesState *state.Client
	
	// 3. Live Data Feed - Series Events API (Real-time WebSocket events)
	eventsManager *events.Manager
	
	// 4. Stats Feed API (Historical aggregated statistics)
	stats *stats.Client
	
	// 5. File Download API (Post-game comprehensive data files)
	fileDownload *files.Client
	
	// Configuration and dependencies
	config     *conf.Config
	rateLimiter *rate.RateLimiter
	logger     zerolog.Logger
	
	// Connection management
	mu sync.RWMutex
	activeConnections map[string]*events.SeriesConnection
}

// NewPlatformClient creates a new GRID platform client
func NewPlatformClient(cfg *conf.Config, rateLimiter *rate.RateLimiter, logger zerolog.Logger) (*PlatformClient, error) {
	// Initialize Central Data client
	centralDataClient, err := central.NewClient(cfg.GridCentralData, cfg.GridAPIKey, rateLimiter, logger)
	if err != nil {
		return nil, fmt.Errorf("failed to create central data client: %w", err)
	}

	// Initialize Series State client
	seriesStateClient, err := state.NewClient(cfg.GridSeriesState, cfg.GridAPIKey, rateLimiter, logger)
	if err != nil {
		return nil, fmt.Errorf("failed to create series state client: %w", err)
	}

	// Initialize Stats Feed client
	statsClient, err := stats.NewClient(cfg.GridStats, cfg.GridAPIKey, rateLimiter, logger)
	if err != nil {
		return nil, fmt.Errorf("failed to create stats client: %w", err)
	}

	// Initialize File Download client
	fileDownloadClient, err := files.NewClient(cfg.GridFileBase, cfg.GridAPIKey, rateLimiter, logger)
	if err != nil {
		return nil, fmt.Errorf("failed to create file download client: %w", err)
	}

	// Initialize Events Manager
	eventsManager, err := events.NewManager(cfg.GridEventsWS, cfg.GridAPIKey, rateLimiter, logger)
	if err != nil {
		return nil, fmt.Errorf("failed to create events manager: %w", err)
	}

	client := &PlatformClient{
		centralData:      centralDataClient,
		seriesState:      seriesStateClient,
		eventsManager:    eventsManager,
		stats:            statsClient,
		fileDownload:     fileDownloadClient,
		config:           cfg,
		rateLimiter:      rateLimiter,
		logger:           logger,
		activeConnections: make(map[string]*events.SeriesConnection),
	}

	// Set logger for rate limiter
	rateLimiter.SetLogger(logger)

	return client, nil
}

// CentralData returns the Central Data client
func (p *PlatformClient) CentralData() *central.Client {
	return p.centralData
}

// SeriesState returns the Series State client
func (p *PlatformClient) SeriesState() *state.Client {
	return p.seriesState
}

// Stats returns the Stats Feed client
func (p *PlatformClient) Stats() *stats.Client {
	return p.stats
}

// FileDownload returns the File Download client
func (p *PlatformClient) FileDownload() *files.Client {
	return p.fileDownload
}

// ConnectToSeries connects to a series WebSocket for real-time events
func (p *PlatformClient) ConnectToSeries(ctx context.Context, seriesID string) error {
	p.mu.Lock()
	defer p.mu.Unlock()

	// Check if already connected
	if _, exists := p.activeConnections[seriesID]; exists {
		p.logger.Debug().Str("series_id", seriesID).Msg("Already connected to series")
		return nil
	}

	// Connect to series events
	conn, err := p.eventsManager.ConnectToSeries(ctx, seriesID)
	if err != nil {
		return fmt.Errorf("failed to connect to series %s: %w", seriesID, err)
	}

	p.activeConnections[seriesID] = conn
	p.logger.Info().Str("series_id", seriesID).Msg("Connected to series events")

	return nil
}

// DisconnectFromSeries disconnects from a series WebSocket
func (p *PlatformClient) DisconnectFromSeries(seriesID string) error {
	p.mu.Lock()
	defer p.mu.Unlock()

	conn, exists := p.activeConnections[seriesID]
	if !exists {
		return nil
	}

	if err := conn.Close(); err != nil {
		p.logger.Error().Err(err).Str("series_id", seriesID).Msg("Failed to close series connection")
	}

	delete(p.activeConnections, seriesID)
	p.logger.Info().Str("series_id", seriesID).Msg("Disconnected from series events")

	return nil
}

// GetActiveConnections returns the list of active series connections
func (p *PlatformClient) GetActiveConnections() []string {
	p.mu.RLock()
	defer p.mu.RUnlock()

	connections := make([]string, 0, len(p.activeConnections))
	for seriesID := range p.activeConnections {
		connections = append(connections, seriesID)
	}

	return connections
}

// IsConnectedToSeries checks if connected to a specific series
func (p *PlatformClient) IsConnectedToSeries(seriesID string) bool {
	p.mu.RLock()
	defer p.mu.RUnlock()

	_, exists := p.activeConnections[seriesID]
	return exists
}

// HealthCheck performs health checks on all GRID API clients
func (p *PlatformClient) HealthCheck(ctx context.Context) map[string]error {
	results := make(map[string]error)

	// Check Central Data API
	if err := p.centralData.HealthCheck(ctx); err != nil {
		results["central_data"] = err
	}

	// Check Series State API
	if err := p.seriesState.HealthCheck(ctx); err != nil {
		results["series_state"] = err
	}

	// Check Stats Feed API
	if err := p.stats.HealthCheck(ctx); err != nil {
		results["stats_feed"] = err
	}

	// Check File Download API
	if err := p.fileDownload.HealthCheck(ctx); err != nil {
		results["file_download"] = err
	}

	// Check Events Manager
	if err := p.eventsManager.HealthCheck(ctx); err != nil {
		results["events_manager"] = err
	}

	return results
}

// Close closes all connections and cleans up resources
func (p *PlatformClient) Close() error {
	p.mu.Lock()
	defer p.mu.Unlock()

	// Close all series connections
	for seriesID, conn := range p.activeConnections {
		if err := conn.Close(); err != nil {
			p.logger.Error().Err(err).Str("series_id", seriesID).Msg("Failed to close series connection")
		}
		delete(p.activeConnections, seriesID)
	}

	// Close events manager
	if err := p.eventsManager.Close(); err != nil {
		p.logger.Error().Err(err).Msg("Failed to close events manager")
	}

	p.logger.Info().Msg("GRID platform client closed")
	return nil
}

// GetRateLimitInfo returns rate limit information for all APIs
func (p *PlatformClient) GetRateLimitInfo() map[string]*rate.RateLimitInfo {
	info := make(map[string]*rate.RateLimitInfo)

	// Get rate limit info for each API type
	if centralInfo, err := p.rateLimiter.GetRateLimitInfo(rate.LimiterTypeCentralData); err == nil {
		info["central_data"] = centralInfo
	}

	if stateInfo, err := p.rateLimiter.GetRateLimitInfo(rate.LimiterTypeSeriesState); err == nil {
		info["series_state"] = stateInfo
	}

	if statsInfo, err := p.rateLimiter.GetRateLimitInfo(rate.LimiterTypeStatsFeed); err == nil {
		info["stats_feed"] = statsInfo
	}

	if fileInfo, err := p.rateLimiter.GetRateLimitInfo(rate.LimiterTypeFileDownload); err == nil {
		info["file_download"] = fileInfo
	}

	return info
}

// LogRateLimitInfo logs current rate limit information
func (p *PlatformClient) LogRateLimitInfo() {
	p.rateLimiter.LogRateLimitInfo()
}

// StartConnectionRotation starts the connection rotation process for WebSocket connections
func (p *PlatformClient) StartConnectionRotation(ctx context.Context) {
	ticker := time.NewTicker(23 * time.Hour) // Rotate every 23 hours
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			p.rotateConnections()
		}
	}
}

// rotateConnections rotates all active WebSocket connections
func (p *PlatformClient) rotateConnections() {
	p.logger.Info().Msg("Starting connection rotation")

	seriesIDs := p.GetActiveConnections()
	for _, seriesID := range seriesIDs {
		p.logger.Debug().Str("series_id", seriesID).Msg("Rotating connection")

		// Disconnect and reconnect
		if err := p.DisconnectFromSeries(seriesID); err != nil {
			p.logger.Error().Err(err).Str("series_id", seriesID).Msg("Failed to disconnect during rotation")
			continue
		}

		// Wait a bit before reconnecting
		time.Sleep(1 * time.Second)

		// Reconnect
		if err := p.ConnectToSeries(context.Background(), seriesID); err != nil {
			p.logger.Error().Err(err).Str("series_id", seriesID).Msg("Failed to reconnect during rotation")
		}
	}

	p.logger.Info().Msg("Connection rotation completed")
}
