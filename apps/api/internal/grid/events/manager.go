package events

import (
	"context"
	"fmt"
	"net/http"
	"sync"
	"time"

	"github.com/gorilla/websocket"
	"github.com/gridpulse/api/internal/rate"
	"github.com/rs/zerolog"
)

// Manager manages WebSocket connections to GRID series events
type Manager struct {
	baseURL     string
	apiKey      string
	rateLimiter *rate.RateLimiter
	logger      zerolog.Logger

	// Connection management
	connections map[string]*SeriesConnection
	mu          sync.RWMutex

	// Event handlers
	eventHandlers []EventHandler

	// Configuration
	maxReconnectAttempts int
	reconnectDelay       time.Duration
	maxConnectionTime    time.Duration
}

// EventHandler is called when events are received
type EventHandler func(seriesID string, event GridTransaction)

// NewManager creates a new Events Manager
func NewManager(baseURL, apiKey string, rateLimiter *rate.RateLimiter, logger zerolog.Logger) (*Manager, error) {
	manager := &Manager{
		baseURL:              baseURL,
		apiKey:               apiKey,
		rateLimiter:          rateLimiter,
		logger:               logger,
		connections:          make(map[string]*SeriesConnection),
		maxReconnectAttempts: 5,
		reconnectDelay:       time.Second,
		maxConnectionTime:    23 * time.Hour, // Rotate before 24h limit
	}

	return manager, nil
}

// ConnectToSeries connects to a series WebSocket for real-time events
func (m *Manager) ConnectToSeries(ctx context.Context, seriesID string) (*SeriesConnection, error) {
	m.mu.Lock()
	defer m.mu.Unlock()

	// Check if already connected
	if conn, exists := m.connections[seriesID]; exists {
		if conn.IsConnected() {
			return conn, nil
		}
		// Remove stale connection
		delete(m.connections, seriesID)
	}

	// Create new connection
	conn := NewSeriesConnection(seriesID, m.baseURL, m.apiKey, m.logger)

	// Connect
	if err := conn.Connect(ctx); err != nil {
		return nil, fmt.Errorf("failed to connect to series %s: %w", seriesID, err)
	}

	// Set up event handling
	conn.SetEventHandler(func(seriesID string, event GridTransaction) {
		m.handleEvent(seriesID, event)
	})

	// Store connection
	m.connections[seriesID] = conn

	// Start connection management
	go m.manageConnection(seriesID, conn)

	m.logger.Info().Str("series_id", seriesID).Msg("Connected to series events")

	return conn, nil
}

// DisconnectFromSeries disconnects from a series
func (m *Manager) DisconnectFromSeries(seriesID string) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	conn, exists := m.connections[seriesID]
	if !exists {
		return nil
	}

	if err := conn.Close(); err != nil {
		m.logger.Error().Err(err).Str("series_id", seriesID).Msg("Failed to close connection")
	}

	delete(m.connections, seriesID)
	m.logger.Info().Str("series_id", seriesID).Msg("Disconnected from series events")

	return nil
}

// GetConnection returns a connection for a series
func (m *Manager) GetConnection(seriesID string) (*SeriesConnection, bool) {
	m.mu.RLock()
	defer m.mu.RUnlock()

	conn, exists := m.connections[seriesID]
	return conn, exists
}

// GetActiveConnections returns all active connections
func (m *Manager) GetActiveConnections() []string {
	m.mu.RLock()
	defer m.mu.RUnlock()

	connections := make([]string, 0, len(m.connections))
	for seriesID, conn := range m.connections {
		if conn.IsConnected() {
			connections = append(connections, seriesID)
		}
	}

	return connections
}

// AddEventHandler adds an event handler
func (m *Manager) AddEventHandler(handler EventHandler) {
	m.eventHandlers = append(m.eventHandlers, handler)
}

// handleEvent distributes events to all handlers
func (m *Manager) handleEvent(seriesID string, event GridTransaction) {
	for _, handler := range m.eventHandlers {
		handler(seriesID, event)
	}
}

// manageConnection manages a connection lifecycle
func (m *Manager) manageConnection(seriesID string, conn *SeriesConnection) {
	// Set up connection rotation timer
	rotationTimer := time.NewTimer(m.maxConnectionTime)
	defer rotationTimer.Stop()

	// Monitor connection health
	ticker := time.NewTicker(30 * time.Second)
	defer ticker.Stop()

	for {
		select {
		case <-rotationTimer.C:
			// Time to rotate connection
			m.logger.Info().Str("series_id", seriesID).Msg("Rotating connection due to time limit")
			m.rotateConnection(seriesID)
			return

		case <-ticker.C:
			// Check connection health
			if !conn.IsConnected() {
				m.logger.Warn().Str("series_id", seriesID).Msg("Connection lost, attempting reconnection")
				if err := m.reconnect(seriesID); err != nil {
					m.logger.Error().Err(err).Str("series_id", seriesID).Msg("Failed to reconnect")
					return
				}
			}
		}
	}
}

// reconnect attempts to reconnect to a series
func (m *Manager) reconnect(seriesID string) error {
	conn, exists := m.GetConnection(seriesID)
	if !exists || conn == nil {
		return fmt.Errorf("no connection found for series %s", seriesID)
	}

	// Close existing connection
	conn.Close()

	// Attempt reconnection with exponential backoff
	for attempt := 0; attempt < m.maxReconnectAttempts; attempt++ {
		delay := m.reconnectDelay * time.Duration(1<<attempt)
		time.Sleep(delay)

		ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
		if err := conn.Connect(ctx); err == nil {
			cancel()
			m.logger.Info().Str("series_id", seriesID).Msg("Successfully reconnected")
			return nil
		}
		cancel()

		m.logger.Warn().Str("series_id", seriesID).Int("attempt", attempt+1).Msg("Reconnection attempt failed")
	}

	return fmt.Errorf("failed to reconnect after %d attempts", m.maxReconnectAttempts)
}

// rotateConnection rotates a connection by disconnecting and reconnecting
func (m *Manager) rotateConnection(seriesID string) {
	// Disconnect
	if err := m.DisconnectFromSeries(seriesID); err != nil {
		m.logger.Error().Err(err).Str("series_id", seriesID).Msg("Failed to disconnect during rotation")
		return
	}

	// Wait a bit before reconnecting
	time.Sleep(2 * time.Second)

	// Reconnect
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	if _, err := m.ConnectToSeries(ctx, seriesID); err != nil {
		m.logger.Error().Err(err).Str("series_id", seriesID).Msg("Failed to reconnect during rotation")
	}
}

// HealthCheck performs a health check on the Events Manager
func (m *Manager) HealthCheck(ctx context.Context) error {
	// Check if we can establish a test connection
	testURL := fmt.Sprintf("%s/test-series-id", m.baseURL)

	// Try to establish a WebSocket connection
	dialer := websocket.Dialer{
		HandshakeTimeout: 10 * time.Second,
	}

	conn, resp, err := dialer.Dial(testURL, http.Header{
		"x-api-key": {m.apiKey},
	})

	if err != nil {
		// We expect an error for a test ID, but we want to ensure the WebSocket endpoint is reachable
		if resp != nil && resp.StatusCode == 404 {
			// 404 is expected for a test ID, so the service is reachable
			return nil
		}
		return fmt.Errorf("WebSocket endpoint not reachable: %w", err)
	}

	// Clean up test connection
	conn.Close()
	return nil
}

// Close closes all connections and cleans up resources
func (m *Manager) Close() error {
	m.mu.Lock()
	defer m.mu.Unlock()

	for seriesID, conn := range m.connections {
		if err := conn.Close(); err != nil {
			m.logger.Error().Err(err).Str("series_id", seriesID).Msg("Failed to close connection")
		}
	}

	m.connections = make(map[string]*SeriesConnection)
	m.logger.Info().Msg("Events manager closed")

	return nil
}

// GetConnectionCount returns the number of active connections
func (m *Manager) GetConnectionCount() int {
	m.mu.RLock()
	defer m.mu.RUnlock()

	count := 0
	for _, conn := range m.connections {
		if conn.IsConnected() {
			count++
		}
	}

	return count
}
