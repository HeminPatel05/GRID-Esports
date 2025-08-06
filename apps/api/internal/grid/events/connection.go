package events

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"sync"
	"time"

	"github.com/gorilla/websocket"
	"github.com/rs/zerolog"
)

// SeriesConnection represents a WebSocket connection to a specific series
type SeriesConnection struct {
	seriesID    string
	baseURL     string
	apiKey      string
	logger      zerolog.Logger
	
	// WebSocket connection
	conn        *websocket.Conn
	mu          sync.RWMutex
	
	// Event handling
	eventHandler EventHandler
	
	// Connection state
	connected   bool
	closed      bool
	
	// Ping/pong for connection health
	pingTicker  *time.Ticker
	pongWait    time.Duration
	pingPeriod  time.Duration
	
	// Message handling
	readPumpDone chan struct{}
	writePumpDone chan struct{}
}

// NewSeriesConnection creates a new series connection
func NewSeriesConnection(seriesID, baseURL, apiKey string, logger zerolog.Logger) *SeriesConnection {
	return &SeriesConnection{
		seriesID:      seriesID,
		baseURL:       baseURL,
		apiKey:        apiKey,
		logger:        logger,
		pongWait:      60 * time.Second,
		pingPeriod:    25 * time.Second,
		readPumpDone:  make(chan struct{}),
		writePumpDone: make(chan struct{}),
	}
}

// Connect establishes a WebSocket connection to the series
func (sc *SeriesConnection) Connect(ctx context.Context) error {
	sc.mu.Lock()
	defer sc.mu.Unlock()

	if sc.closed {
		return fmt.Errorf("connection is closed")
	}

	// Build WebSocket URL
	wsURL := fmt.Sprintf("%s/%s?key=%s", sc.baseURL, sc.seriesID, sc.apiKey)
	
	// Set up dialer with timeout
	dialer := websocket.Dialer{
		HandshakeTimeout: 10 * time.Second,
	}

	// Set headers
	headers := http.Header{}
	headers.Set("x-api-key", sc.apiKey)

	// Establish connection
	conn, resp, err := dialer.DialContext(ctx, wsURL, headers)
	if err != nil {
		if resp != nil {
			return fmt.Errorf("failed to connect to %s: status %d, error: %w", wsURL, resp.StatusCode, err)
		}
		return fmt.Errorf("failed to connect to %s: %w", wsURL, err)
	}

	// Configure connection
	conn.SetReadLimit(512 * 1024) // 512KB max message size
	conn.SetReadDeadline(time.Now().Add(sc.pongWait))
	conn.SetPongHandler(func(string) error {
		conn.SetReadDeadline(time.Now().Add(sc.pongWait))
		return nil
	})

	sc.conn = conn
	sc.connected = true

	// Start message pumps
	go sc.readPump()
	go sc.writePump()

	sc.logger.Info().Str("series_id", sc.seriesID).Msg("WebSocket connection established")

	return nil
}

// Close closes the WebSocket connection
func (sc *SeriesConnection) Close() error {
	sc.mu.Lock()
	defer sc.mu.Unlock()

	if sc.closed {
		return nil
	}

	sc.closed = true
	sc.connected = false

	// Stop ping ticker
	if sc.pingTicker != nil {
		sc.pingTicker.Stop()
	}

	// Close WebSocket connection
	if sc.conn != nil {
		// Send close message
		sc.conn.WriteMessage(websocket.CloseMessage, websocket.FormatCloseMessage(websocket.CloseNormalClosure, ""))
		
		// Wait for pumps to finish
		select {
		case <-sc.readPumpDone:
		case <-time.After(5 * time.Second):
		}
		
		select {
		case <-sc.writePumpDone:
		case <-time.After(5 * time.Second):
		}

		sc.conn.Close()
		sc.conn = nil
	}

	sc.logger.Info().Str("series_id", sc.seriesID).Msg("WebSocket connection closed")

	return nil
}

// IsConnected returns true if the connection is active
func (sc *SeriesConnection) IsConnected() bool {
	sc.mu.RLock()
	defer sc.mu.RUnlock()
	return sc.connected && !sc.closed && sc.conn != nil
}

// SetEventHandler sets the event handler for this connection
func (sc *SeriesConnection) SetEventHandler(handler EventHandler) {
	sc.eventHandler = handler
}

// readPump handles incoming WebSocket messages
func (sc *SeriesConnection) readPump() {
	defer func() {
		sc.mu.Lock()
		sc.connected = false
		sc.mu.Unlock()
		close(sc.readPumpDone)
	}()

	for {
		sc.mu.RLock()
		if sc.closed || sc.conn == nil {
			sc.mu.RUnlock()
			return
		}
		conn := sc.conn
		sc.mu.RUnlock()

		// Read message
		_, message, err := conn.ReadMessage()
		if err != nil {
			if websocket.IsUnexpectedCloseError(err, websocket.CloseGoingAway, websocket.CloseAbnormalClosure) {
				sc.logger.Error().Err(err).Str("series_id", sc.seriesID).Msg("WebSocket read error")
			}
			return
		}

		// Parse message
		var transaction GridTransaction
		if err := json.Unmarshal(message, &transaction); err != nil {
			sc.logger.Warn().Err(err).Str("series_id", sc.seriesID).Str("message", string(message)).Msg("Failed to parse message")
			continue
		}

		// Handle event
		if sc.eventHandler != nil {
			sc.eventHandler(sc.seriesID, transaction)
		}

		// Reset read deadline
		conn.SetReadDeadline(time.Now().Add(sc.pongWait))
	}
}

// writePump handles outgoing WebSocket messages and ping/pong
func (sc *SeriesConnection) writePump() {
	defer func() {
		close(sc.writePumpDone)
	}()

	// Start ping ticker
	sc.pingTicker = time.NewTicker(sc.pingPeriod)
	defer sc.pingTicker.Stop()

	for {
		select {
		case <-sc.pingTicker.C:
			sc.mu.RLock()
			if sc.closed || sc.conn == nil {
				sc.mu.RUnlock()
				return
			}
			conn := sc.conn
			sc.mu.RUnlock()

			// Send ping
			if err := conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				sc.logger.Error().Err(err).Str("series_id", sc.seriesID).Msg("Failed to send ping")
				return
			}

		case <-sc.readPumpDone:
			return
		}
	}
}

// SendMessage sends a message through the WebSocket connection
func (sc *SeriesConnection) SendMessage(messageType int, data []byte) error {
	sc.mu.RLock()
	defer sc.mu.RUnlock()

	if !sc.connected || sc.closed || sc.conn == nil {
		return fmt.Errorf("connection is not active")
	}

	return sc.conn.WriteMessage(messageType, data)
}

// GetSeriesID returns the series ID for this connection
func (sc *SeriesConnection) GetSeriesID() string {
	return sc.seriesID
}

// GetConnectionInfo returns information about the connection
func (sc *SeriesConnection) GetConnectionInfo() ConnectionInfo {
	sc.mu.RLock()
	defer sc.mu.RUnlock()

	return ConnectionInfo{
		SeriesID:    sc.seriesID,
		Connected:   sc.connected,
		Closed:      sc.closed,
		RemoteAddr:  sc.conn.RemoteAddr().String(),
		LocalAddr:   sc.conn.LocalAddr().String(),
	}
}

// ConnectionInfo contains information about a connection
type ConnectionInfo struct {
	SeriesID   string `json:"seriesId"`
	Connected  bool   `json:"connected"`
	Closed     bool   `json:"closed"`
	RemoteAddr string `json:"remoteAddr"`
	LocalAddr  string `json:"localAddr"`
}

// GridTransaction represents a GRID WebSocket transaction
type GridTransaction struct {
	ID        string                 `json:"id"`
	Type      string                 `json:"type"`
	Timestamp string                 `json:"timestamp"`
	SeriesID  string                 `json:"seriesId"`
	GameID    string                 `json:"gameId"`
	RoundID   string                 `json:"roundId"`
	Data      map[string]interface{} `json:"data"`
	Metadata  *TransactionMetadata   `json:"metadata,omitempty"`
}

// TransactionMetadata contains metadata about a transaction
type TransactionMetadata struct {
	Version   string `json:"version"`
	Source    string `json:"source"`
	Reversion bool   `json:"reversion"`
	Offset    int64  `json:"offset"`
}
