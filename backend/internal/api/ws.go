package api

import (
	"encoding/json"
	"log"
	"net/http"
	"sync"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
	"ticketing/internal/storage"
)

var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool {
		return true
	},
}

type WSMessage struct {
	Type string      `json:"type"`
	Data interface{} `json:"data"`
}

type WSHub struct {
	clients   map[*websocket.Conn]bool
	broadcast chan WSMessage
	mu        sync.Mutex
	logger    *log.Logger
}

func NewWSHub() *WSHub {
	return &WSHub{
		clients:   make(map[*websocket.Conn]bool),
		broadcast: make(chan WSMessage, 256),
		logger:    log.New(log.Writer(), "[WS Hub] ", log.LstdFlags),
	}
}

func (h *WSHub) Start() {
	go h.run()
}

func (h *WSHub) run() {
	for msg := range h.broadcast {
		h.mu.Lock()
		for client := range h.clients {
			err := client.WriteJSON(msg)
			if err != nil {
				h.logger.Printf("Error sending message to client: %v", err)
				client.Close()
				delete(h.clients, client)
			}
		}
		h.mu.Unlock()
	}
}

func (h *WSHub) AddClient(conn *websocket.Conn) {
	h.mu.Lock()
	defer h.mu.Unlock()
	h.clients[conn] = true
	h.logger.Printf("New client connected. Total: %d", len(h.clients))
}

func (h *WSHub) RemoveClient(conn *websocket.Conn) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if _, ok := h.clients[conn]; ok {
		delete(h.clients, conn)
		conn.Close()
		h.logger.Printf("Client disconnected. Total: %d", len(h.clients))
	}
}

func (h *WSHub) Broadcast(msg WSMessage) {
	select {
	case h.broadcast <- msg:
	default:
		h.logger.Println("Broadcast channel full, dropping message")
	}
}

func (h *WSHub) BroadcastTicketUpdate(ticket *storage.Ticket) {
	msg := WSMessage{
		Type: "ticket_updated",
		Data: ticket,
	}
	h.Broadcast(msg)
}

func (h *WSHub) HandleWebSocket(c *gin.Context) {
	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		h.logger.Printf("Failed to upgrade connection: %v", err)
		return
	}

	h.AddClient(conn)
	defer h.RemoveClient(conn)

	for {
		_, msg, err := conn.ReadMessage()
		if err != nil {
			if websocket.IsUnexpectedCloseError(err, websocket.CloseGoingAway, websocket.CloseAbnormalClosure) {
				h.logger.Printf("Read error: %v", err)
			}
			break
		}

		var received WSMessage
		if err := json.Unmarshal(msg, &received); err != nil {
			h.logger.Printf("Invalid message: %v", err)
			continue
		}

		switch received.Type {
		case "ping":
			pongMsg := WSMessage{
				Type: "pong",
				Data: nil,
			}
			conn.WriteJSON(pongMsg)
		}
	}
}

func (h *WSHub) RegisterRoutes(r *gin.Engine) {
	r.GET("/ws", h.HandleWebSocket)
}
