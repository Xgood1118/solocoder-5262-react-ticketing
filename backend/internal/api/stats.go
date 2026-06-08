package api

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"ticketing/internal/domain"
	"ticketing/internal/middleware"
)

type StatsHandler struct {
	service *domain.StatsService
}

func NewStatsHandler(service *domain.StatsService) *StatsHandler {
	return &StatsHandler{
		service: service,
	}
}

func (h *StatsHandler) GetSummary(c *gin.Context) {
	if !middleware.IsAgentOrAdmin(c) {
		c.JSON(http.StatusForbidden, gin.H{"error": "permission denied"})
		return
	}

	summary, err := h.service.GetSummary()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, summary)
}

func (h *StatsHandler) GetDailyStats(c *gin.Context) {
	if !middleware.IsAgentOrAdmin(c) {
		c.JSON(http.StatusForbidden, gin.H{"error": "permission denied"})
		return
	}

	startDate := c.Query("start_date")
	endDate := c.Query("end_date")

	stats, err := h.service.GetDailyStats(startDate, endDate)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"stats": stats})
}

func (h *StatsHandler) GetAgentRankings(c *gin.Context) {
	if !middleware.IsAgentOrAdmin(c) {
		c.JSON(http.StatusForbidden, gin.H{"error": "permission denied"})
		return
	}

	startDate := c.Query("start_date")
	endDate := c.Query("end_date")

	stats, err := h.service.GetAgentRankings(startDate, endDate)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"agents": stats})
}

func (h *StatsHandler) RegisterRoutes(r *gin.RouterGroup, authMiddleware gin.HandlerFunc) {
	stats := r.Group("/stats")
	stats.Use(authMiddleware)
	{
		stats.GET("/summary", h.GetSummary)
		stats.GET("/daily", h.GetDailyStats)
		stats.GET("/agents", h.GetAgentRankings)
	}
}
