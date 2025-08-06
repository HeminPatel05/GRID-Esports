package http

import (
	"crypto/rand"
	"encoding/hex"
	"net/http"
	"strings"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/websocket/v2"
	"github.com/gridpulse/api/internal/ws"
	"github.com/rs/zerolog"
)

// RegisterWS registers WebSocket routes
func RegisterWS(app *fiber.App, hub *ws.Hub) {
	// WebSocket upgrade middleware
	app.Use("/rt", func(c *fiber.Ctx) error {
		// Check if the request is a WebSocket upgrade
		if websocket.IsWebSocketUpgrade(c) {
			c.Locals("allowed", true)
			return c.Next()
		}
		return fiber.ErrUpgradeRequired
	})

	// WebSocket route
	app.Get("/rt/connect", websocket.New(func(conn *websocket.Conn) {
		handleWebSocketConnection(conn, hub)
	}))
}

// handleWebSocketConnection handles a new WebSocket connection
func handleWebSocketConnection(conn *websocket.Conn, hub *ws.Hub) {
	// Generate unique client ID
	clientID := generateClientID()
	
	// Get room from query parameter (default to "general")
	room := conn.Query("room", "general")
	
	// Create new client
	client := ws.NewClient(hub, conn, room, clientID, zerolog.Nop())
	
	// Register client with hub
	hub.Register <- client
	
	// Start client pumps
	go client.ReadPump()
	go client.WritePump()
}

// generateClientID generates a unique client ID
func generateClientID() string {
	bytes := make([]byte, 8)
	rand.Read(bytes)
	return hex.EncodeToString(bytes)
}

// WebSocketHandler handles WebSocket connections
type WebSocketHandler struct {
	hub    *ws.Hub
	logger zerolog.Logger
}

// NewWebSocketHandler creates a new WebSocket handler
func NewWebSocketHandler(hub *ws.Hub, logger zerolog.Logger) *WebSocketHandler {
	return &WebSocketHandler{
		hub:    hub,
		logger: logger,
	}
}

// HandleWebSocket handles WebSocket upgrade requests
func (h *WebSocketHandler) HandleWebSocket(c *fiber.Ctx) error {
	// Check if WebSocket upgrade is allowed
	if !c.Locals("allowed").(bool) {
		return fiber.ErrUpgradeRequired
	}

	// Get room from query parameter
	room := c.Query("room", "general")
	
	// Validate room name
	if !isValidRoomName(room) {
		return c.Status(http.StatusBadRequest).JSON(fiber.Map{
			"error": fiber.Map{
				"code":    "INVALID_ROOM",
				"message": "Invalid room name",
			},
		})
	}

	// Upgrade to WebSocket
	return websocket.New(func(conn *websocket.Conn) {
		h.handleConnection(conn, room)
	})(c)
}

// handleConnection handles a WebSocket connection
func (h *WebSocketHandler) handleConnection(conn *websocket.Conn, room string) {
	// Generate unique client ID
	clientID := generateClientID()
	
	// Create new client
	client := ws.NewClient(h.hub, conn, room, clientID, h.logger)
	
	// Register client with hub
	h.hub.Register <- client
	
	h.logger.Info().
		Str("client_id", clientID).
		Str("room", room).
		Str("remote_addr", conn.RemoteAddr().String()).
		Msg("WebSocket connection established")
	
	// Start client pumps
	go client.ReadPump()
	go client.WritePump()
}

// isValidRoomName validates a room name
func isValidRoomName(room string) bool {
	if room == "" {
		return false
	}
	
	// Check for invalid characters
	if strings.ContainsAny(room, " \t\n\r") {
		return false
	}
	
	// Check length
	if len(room) > 100 {
		return false
	}
	
	// Check for reserved prefixes
	reservedPrefixes := []string{"system:", "admin:", "internal:"}
	for _, prefix := range reservedPrefixes {
		if strings.HasPrefix(room, prefix) {
			return false
		}
	}
	
	return true
}

// BroadcastToSeries broadcasts a message to all clients following a specific series
func (h *WebSocketHandler) BroadcastToSeries(seriesID string, messageType string, data interface{}) {
	h.hub.BroadcastToSeries(seriesID, messageType, data)
}

// GetConnectionStats returns connection statistics
func (h *WebSocketHandler) GetConnectionStats() map[string]interface{} {
	return h.hub.GetRoomStats()
}
