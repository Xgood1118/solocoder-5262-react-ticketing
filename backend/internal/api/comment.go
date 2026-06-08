package api

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"ticketing/internal/domain"
	"ticketing/internal/middleware"
)

type CommentHandler struct {
	service *domain.CommentService
}

func NewCommentHandler(service *domain.CommentService) *CommentHandler {
	return &CommentHandler{
		service: service,
	}
}

type addCommentRequest struct {
	Body          string   `json:"body" binding:"required"`
	AttachmentIDs []string `json:"attachment_ids"`
}

func (h *CommentHandler) ListComments(c *gin.Context) {
	ticketID, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid ticket ID"})
		return
	}

	isAgent := middleware.IsAgentOrAdmin(c)

	comments, err := h.service.GetComments(ticketID, isAgent)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"comments": comments})
}

func (h *CommentHandler) AddComment(c *gin.Context) {
	ticketID, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid ticket ID"})
		return
	}

	var req addCommentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	authorID := middleware.GetCurrentUserID(c)

	comment, err := h.service.AddComment(ticketID, authorID, req.Body, req.AttachmentIDs)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, comment)
}

func (h *CommentHandler) AddInternalComment(c *gin.Context) {
	ticketID, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid ticket ID"})
		return
	}

	if !middleware.IsAgentOrAdmin(c) {
		c.JSON(http.StatusForbidden, gin.H{"error": "only agents can add internal comments"})
		return
	}

	var req addCommentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	authorID := middleware.GetCurrentUserID(c)

	comment, err := h.service.AddInternalComment(ticketID, authorID, req.Body, req.AttachmentIDs)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, comment)
}

func (h *CommentHandler) RegisterRoutes(r *gin.RouterGroup, authMiddleware gin.HandlerFunc) {
	tickets := r.Group("/tickets")
	tickets.Use(authMiddleware)
	{
		tickets.GET("/:id/comments", h.ListComments)
		tickets.POST("/:id/comments", h.AddComment)
		tickets.POST("/:id/comments/internal", h.AddInternalComment)
	}
}
