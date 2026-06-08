package api

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"ticketing/internal/domain"
	"ticketing/internal/middleware"
	"ticketing/internal/storage"
)

type UserHandler struct {
	service *domain.UserService
}

func NewUserHandler(service *domain.UserService) *UserHandler {
	return &UserHandler{
		service: service,
	}
}

type loginRequest struct {
	UserID int64 `json:"user_id" binding:"required"`
}

func (h *UserHandler) ListUsers(c *gin.Context) {
	if !middleware.IsAgentOrAdmin(c) {
		c.JSON(http.StatusForbidden, gin.H{"error": "permission denied"})
		return
	}

	role := storage.UserRole(c.Query("role"))

	users, err := h.service.ListUsers(role)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"users": users})
}

func (h *UserHandler) ListPublicUsers(c *gin.Context) {
	role := storage.UserRole(c.Query("role"))

	users, err := h.service.ListUsers(role)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"users": users})
}

func (h *UserHandler) GetMe(c *gin.Context) {
	userID := middleware.GetCurrentUserID(c)

	user, err := h.service.GetUser(userID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "user not found"})
		return
	}

	c.JSON(http.StatusOK, user)
}

func (h *UserHandler) Login(c *gin.Context) {
	var req loginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	user, err := h.service.Login(req.UserID)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid user ID"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"user": user,
		"token": strconv.FormatInt(user.ID, 10),
	})
}

func (h *UserHandler) RegisterRoutes(r *gin.RouterGroup, authMiddleware gin.HandlerFunc) {
	r.POST("/login", h.Login)
	r.GET("/users/public", h.ListPublicUsers)

	users := r.Group("/users")
	users.Use(authMiddleware)
	{
		users.GET("", h.ListUsers)
		users.GET("/me", h.GetMe)
	}
}
