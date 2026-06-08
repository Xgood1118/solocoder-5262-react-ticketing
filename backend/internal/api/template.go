package api

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"ticketing/internal/domain"
	"ticketing/internal/middleware"
)

type TemplateHandler struct {
	service *domain.TemplateService
}

func NewTemplateHandler(service *domain.TemplateService) *TemplateHandler {
	return &TemplateHandler{
		service: service,
	}
}

type createTemplateRequest struct {
	Title    string `json:"title" binding:"required"`
	Body     string `json:"body" binding:"required"`
	Category string `json:"category"`
}

func (h *TemplateHandler) ListTemplates(c *gin.Context) {
	if !middleware.IsAgentOrAdmin(c) {
		c.JSON(http.StatusForbidden, gin.H{"error": "permission denied"})
		return
	}

	category := c.Query("category")

	templates, err := h.service.ListTemplates(category)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"templates": templates})
}

func (h *TemplateHandler) CreateTemplate(c *gin.Context) {
	if !middleware.IsAgentOrAdmin(c) {
		c.JSON(http.StatusForbidden, gin.H{"error": "permission denied"})
		return
	}

	var req createTemplateRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	template, err := h.service.CreateTemplate(req.Title, req.Body, req.Category)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, template)
}

func (h *TemplateHandler) RegisterRoutes(r *gin.RouterGroup, authMiddleware gin.HandlerFunc) {
	templates := r.Group("/templates")
	templates.Use(authMiddleware)
	{
		templates.GET("", h.ListTemplates)
		templates.POST("", h.CreateTemplate)
	}
}
