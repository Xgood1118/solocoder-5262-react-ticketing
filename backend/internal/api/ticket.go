package api

import (
	"net/http"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"
	"ticketing/internal/domain"
	"ticketing/internal/middleware"
	"ticketing/internal/storage"
)

type TicketHandler struct {
	service *domain.TicketService
}

func NewTicketHandler(service *domain.TicketService) *TicketHandler {
	return &TicketHandler{
		service: service,
	}
}

type createTicketRequest struct {
	Title       string   `json:"title" binding:"required"`
	Description string   `json:"description"`
	Priority    string   `json:"priority"`
	Category    string   `json:"category"`
	Tags        []string `json:"tags"`
}

type updateTicketRequest struct {
	Title       string   `json:"title"`
	Description string   `json:"description"`
	Priority    string   `json:"priority"`
	Status      string   `json:"status"`
	Category    string   `json:"category"`
	Tags        []string `json:"tags"`
}

type assignRequest struct {
	AgentID int64 `json:"agent_id"`
}

func (h *TicketHandler) ListTickets(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "20"))
	sort := c.DefaultQuery("sort", "created_at_desc")

	filter := storage.TicketListFilter{}

	if statusStr := c.Query("status"); statusStr != "" {
		statuses := strings.Split(statusStr, ",")
		for _, s := range statuses {
			filter.Status = append(filter.Status, storage.TicketStatus(strings.TrimSpace(s)))
		}
	}

	if priorityStr := c.Query("priority"); priorityStr != "" {
		priorities := strings.Split(priorityStr, ",")
		for _, p := range priorities {
			filter.Priority = append(filter.Priority, storage.TicketPriority(strings.TrimSpace(p)))
		}
	}

	if category := c.Query("category"); category != "" {
		filter.Category = category
	}

	if query := c.Query("q"); query != "" {
		filter.Query = query
	}

	userRole := middleware.GetCurrentUserRole(c)
	userID := middleware.GetCurrentUserID(c)

	if userRole == storage.RoleCustomer {
		filter.CustomerID = userID
	}

	if agentIDStr := c.Query("agent_id"); agentIDStr != "" {
		if agentID, err := strconv.ParseInt(agentIDStr, 10, 64); err == nil {
			if userRole != storage.RoleCustomer {
				filter.AgentID = agentID
			}
		}
	}

	pagination := storage.Pagination{
		Page:     page,
		PageSize: pageSize,
	}

	result, err := h.service.ListTickets(filter, pagination, sort)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"tickets":   result.Tickets,
		"total":     result.Total,
		"page":      result.Page,
		"page_size": result.PageSize,
	})
}

func (h *TicketHandler) GetTicket(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid ticket ID"})
		return
	}

	ticket, err := h.service.GetTicket(id)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "ticket not found"})
		return
	}

	userRole := middleware.GetCurrentUserRole(c)
	userID := middleware.GetCurrentUserID(c)

	if userRole == storage.RoleCustomer && ticket.CustomerID != userID {
		c.JSON(http.StatusForbidden, gin.H{"error": "access denied"})
		return
	}

	c.JSON(http.StatusOK, ticket)
}

func (h *TicketHandler) CreateTicket(c *gin.Context) {
	var req createTicketRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	userID := middleware.GetCurrentUserID(c)
	userRole := middleware.GetCurrentUserRole(c)

	customerID := userID
	if userRole != storage.RoleCustomer {
		c.JSON(http.StatusForbidden, gin.H{"error": "only customers can create tickets"})
		return
	}

	ticket, err := h.service.CreateTicket(
		req.Title,
		req.Description,
		storage.TicketPriority(req.Priority),
		customerID,
		req.Category,
		req.Tags,
	)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, ticket)
}

func (h *TicketHandler) UpdateTicket(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid ticket ID"})
		return
	}

	userRole := middleware.GetCurrentUserRole(c)
	if userRole == storage.RoleCustomer {
		c.JSON(http.StatusForbidden, gin.H{"error": "only agents can update tickets"})
		return
	}

	var req updateTicketRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	updates := make(map[string]interface{})
	if req.Title != "" {
		updates["title"] = req.Title
	}
	if req.Description != "" {
		updates["description"] = req.Description
	}
	if req.Priority != "" {
		updates["priority"] = req.Priority
	}
	if req.Status != "" {
		updates["status"] = req.Status
	}
	if req.Category != "" {
		updates["category"] = req.Category
	}
	if req.Tags != nil {
		updates["tags"] = req.Tags
	}

	ticket, err := h.service.UpdateTicket(id, updates)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, ticket)
}

func (h *TicketHandler) AutoAssign(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid ticket ID"})
		return
	}

	if !middleware.IsAgentOrAdmin(c) {
		c.JSON(http.StatusForbidden, gin.H{"error": "permission denied"})
		return
	}

	ticket, err := h.service.AutoAssign(id)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, ticket)
}

func (h *TicketHandler) TransferTicket(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid ticket ID"})
		return
	}

	if !middleware.IsAgentOrAdmin(c) {
		c.JSON(http.StatusForbidden, gin.H{"error": "permission denied"})
		return
	}

	var req assignRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if req.AgentID == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "agent_id is required"})
		return
	}

	ticket, err := h.service.TransferTicket(id, req.AgentID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, ticket)
}

func (h *TicketHandler) RegisterRoutes(r *gin.RouterGroup, authMiddleware gin.HandlerFunc) {
	tickets := r.Group("/tickets")
	tickets.Use(authMiddleware)
	{
		tickets.GET("", h.ListTickets)
		tickets.POST("", h.CreateTicket)
		tickets.GET("/:id", h.GetTicket)
		tickets.PUT("/:id", h.UpdateTicket)
		tickets.POST("/:id/assign", h.AutoAssign)
		tickets.POST("/:id/transfer", h.TransferTicket)
	}
}
