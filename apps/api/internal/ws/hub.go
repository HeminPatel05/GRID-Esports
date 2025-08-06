package ws

import (
	"encoding/json"
	"sync"
	"time"

	"github.com/gorilla/websocket"
	"github.com/rs/zerolog"
)

// Hub manages WebSocket connections for mobile clients
type Hub struct {
	// Registered clients by room
	rooms map[string]map[*Client]bool

	// Room management
	register   chan *Client
	unregister chan *Client

	// Broadcasting
	broadcast chan *BroadcastMessage

	// Configuration
	logger zerolog.Logger

	// State
	running bool
	mu      sync.RWMutex
}

// NewHub creates a new WebSocket hub
func NewHub(logger zerolog.Logger) *Hub {
	return &Hub{
		rooms:      make(map[string]map[*Client]bool),
		register:   make(chan *Client),
		unregister: make(chan *Client),
		broadcast:  make(chan *BroadcastMessage),
		logger:     logger,
		running:    false,
	}
}

// Run starts the hub's main loop
func (h *Hub) Run() {
	h.mu.Lock()
	h.running = true
	h.mu.Unlock()

	h.logger.Info().Msg("WebSocket hub started")

	for {
		select {
		case client := <-h.register:
			h.registerClient(client)

		case client := <-h.unregister:
			h.unregisterClient(client)

		case message := <-h.broadcast:
			h.broadcastMessage(message)
		}
	}
}

// registerClient registers a new client
func (h *Hub) registerClient(client *Client) {
	h.mu.Lock()
	defer h.mu.Unlock()

	room := client.room
	if h.rooms[room] == nil {
		h.rooms[room] = make(map[*Client]bool)
	}

	h.rooms[room][client] = true
	h.logger.Info().Str("room", room).Str("client_id", client.id).Msg("Client registered to room")

	// Send welcome message
	welcomeMsg := &ClientMessage{
		Type: "welcome",
		Data: map[string]interface{}{
			"room":      room,
			"clientId":  client.id,
			"timestamp": time.Now().UTC(),
		},
	}

	client.send <- welcomeMsg
}

// unregisterClient unregisters a client
func (h *Hub) unregisterClient(client *Client) {
	h.mu.Lock()
	defer h.mu.Unlock()

	room := client.room
	if h.rooms[room] != nil {
		if _, ok := h.rooms[room][client]; ok {
			delete(h.rooms[room], client)
			close(client.send)

			// Remove empty rooms
			if len(h.rooms[room]) == 0 {
				delete(h.rooms, room)
			}

			h.logger.Info().Str("room", room).Str("client_id", client.id).Msg("Client unregistered from room")
		}
	}
}

// broadcastMessage broadcasts a message to all clients in a room
func (h *Hub) broadcastMessage(message *BroadcastMessage) {
	h.mu.RLock()
	defer h.mu.RUnlock()

	room := message.Room
	if h.rooms[room] != nil {
		for client := range h.rooms[room] {
			select {
			case client.send <- message.Message:
			default:
				// Client's send buffer is full, close connection
				h.logger.Warn().Str("client_id", client.id).Msg("Client send buffer full, closing connection")
				client.conn.Close()
			}
		}
	}
}

// BroadcastToRoom broadcasts a message to a specific room
func (h *Hub) BroadcastToRoom(room string, messageType string, data interface{}) {
	msg := &ClientMessage{
		Type: messageType,
		Data: data,
	}

	broadcastMsg := &BroadcastMessage{
		Room:    room,
		Message: msg,
	}

	h.broadcast <- broadcastMsg
}

// BroadcastToSeries broadcasts a message to all clients following a specific series
func (h *Hub) BroadcastToSeries(seriesID string, messageType string, data interface{}) {
	room := "series:" + seriesID
	h.BroadcastToRoom(room, messageType, data)
}

// GetRoomStats returns statistics about rooms and clients
func (h *Hub) GetRoomStats() map[string]interface{} {
	h.mu.RLock()
	defer h.mu.RUnlock()

	stats := make(map[string]interface{})
	totalClients := 0

	for room, clients := range h.rooms {
		clientCount := len(clients)
		stats[room] = map[string]interface{}{
			"clientCount": clientCount,
		}
		totalClients += clientCount
	}

	stats["totalRooms"] = len(h.rooms)
	stats["totalClients"] = totalClients

	return stats
}

// Shutdown gracefully shuts down the hub
func (h *Hub) Shutdown() {
	h.mu.Lock()
	h.running = false
	h.mu.Unlock()

	h.logger.Info().Msg("WebSocket hub shutting down")

	// Close all client connections
	h.mu.RLock()
	for room, clients := range h.rooms {
		for client := range clients {
			client.conn.Close()
		}
		delete(h.rooms, room)
	}
	h.mu.RUnlock()

	h.logger.Info().Msg("WebSocket hub shutdown complete")
}

// BroadcastMessage represents a message to be broadcast to a room
type BroadcastMessage struct {
	Room    string         `json:"room"`
	Message *ClientMessage `json:"message"`
}

// ClientMessage represents a message sent to or from a client
type ClientMessage struct {
	Type string      `json:"type"`
	Data interface{} `json:"data"`
}

// Client represents a WebSocket client connection
type Client struct {
	hub    *Hub
	conn   *websocket.Conn
	send   chan *ClientMessage
	room   string
	id     string
	logger zerolog.Logger
}

// NewClient creates a new client
func NewClient(hub *Hub, conn *websocket.Conn, room, id string, logger zerolog.Logger) *Client {
	return &Client{
		hub:    hub,
		conn:   conn,
		send:   make(chan *ClientMessage, 256),
		room:   room,
		id:     id,
		logger: logger,
	}
}

// readPump handles incoming messages from the client
func (c *Client) readPump() {
	defer func() {
		c.hub.unregister <- c
		c.conn.Close()
	}()

	c.conn.SetReadLimit(512 * 1024) // 512KB max message size
	c.conn.SetReadDeadline(time.Now().Add(60 * time.Second))
	c.conn.SetPongHandler(func(string) error {
		c.conn.SetReadDeadline(time.Now().Add(60 * time.Second))
		return nil
	})

	for {
		_, message, err := c.conn.ReadMessage()
		if err != nil {
			if websocket.IsUnexpectedCloseError(err, websocket.CloseGoingAway, websocket.CloseAbnormalClosure) {
				c.logger.Error().Err(err).Str("client_id", c.id).Msg("WebSocket read error")
			}
			break
		}

		// Parse message
		var clientMsg ClientMessage
		if err := json.Unmarshal(message, &clientMsg); err != nil {
			c.logger.Warn().Err(err).Str("client_id", c.id).Str("message", string(message)).Msg("Failed to parse client message")
			continue
		}

		// Handle message
		c.handleMessage(&clientMsg)
	}
}

// writePump handles outgoing messages to the client
func (c *Client) writePump() {
	ticker := time.NewTicker(54 * time.Second) // Send ping every 54 seconds
	defer func() {
		ticker.Stop()
		c.conn.Close()
	}()

	for {
		select {
		case message, ok := <-c.send:
			c.conn.SetWriteDeadline(time.Now().Add(10 * time.Second))
			if !ok {
				c.conn.WriteMessage(websocket.CloseMessage, []byte{})
				return
			}

			w, err := c.conn.NextWriter(websocket.TextMessage)
			if err != nil {
				return
			}

			jsonData, err := json.Marshal(message)
			if err != nil {
				c.logger.Error().Err(err).Msg("Failed to marshal message")
				continue
			}

			w.Write(jsonData)

			if err := w.Close(); err != nil {
				return
			}

		case <-ticker.C:
			c.conn.SetWriteDeadline(time.Now().Add(10 * time.Second))
			if err := c.conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				return
			}
		}
	}
}

// handleMessage handles incoming messages from the client
func (c *Client) handleMessage(message *ClientMessage) {
	switch message.Type {
	case "ping":
		// Respond to ping
		response := &ClientMessage{
			Type: "pong",
			Data: map[string]interface{}{
				"timestamp": time.Now().UTC(),
			},
		}
		c.send <- response

	case "join_room":
		// Handle room joining
		if roomData, ok := message.Data.(map[string]interface{}); ok {
			if newRoom, ok := roomData["room"].(string); ok {
				// Leave current room
				c.hub.unregister <- c

				// Join new room
				c.room = newRoom
				c.hub.register <- c

				c.logger.Info().Str("client_id", c.id).Str("room", newRoom).Msg("Client joined new room")
			}
		}

	case "leave_room":
		// Handle room leaving
		c.hub.unregister <- c
		c.logger.Info().Str("client_id", c.id).Str("room", c.room).Msg("Client left room")

	default:
		c.logger.Debug().Str("client_id", c.id).Str("message_type", message.Type).Msg("Received unknown message type")
	}
}

// GetClientInfo returns information about the client
func (c *Client) GetClientInfo() map[string]interface{} {
	return map[string]interface{}{
		"id":         c.id,
		"room":       c.room,
		"connected":  true,
		"remoteAddr": c.conn.RemoteAddr().String(),
	}
}
