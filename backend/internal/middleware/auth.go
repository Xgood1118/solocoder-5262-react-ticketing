package middleware

import (
	"net/http"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"
	"ticketing/internal/storage"
)

type contextKey string

const (
	UserIDKey   contextKey = "user_id"
	UserRoleKey contextKey = "user_role"
)

func AuthMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		userIDStr := c.GetHeader("X-User-ID")
		userRole := c.GetHeader("X-User-Role")

		if userIDStr == "" || userRole == "" {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "missing authentication headers"})
			c.Abort()
			return
		}

		userID, err := strconv.ParseInt(userIDStr, 10, 64)
		if err != nil {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid user ID"})
			c.Abort()
			return
		}

		userRole = strings.ToLower(userRole)
		if userRole != string(storage.RoleCustomer) &&
			userRole != string(storage.RoleAgent) &&
			userRole != string(storage.RoleAdmin) {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid user role"})
			c.Abort()
			return
		}

		c.Set(string(UserIDKey), userID)
		c.Set(string(UserRoleKey), storage.UserRole(userRole))
		c.Next()
	}
}

func RequireAgentOrAdmin() gin.HandlerFunc {
	return func(c *gin.Context) {
		role, exists := c.Get(string(UserRoleKey))
		if !exists {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
			c.Abort()
			return
		}

		userRole := role.(storage.UserRole)
		if userRole != storage.RoleAgent && userRole != storage.RoleAdmin {
			c.JSON(http.StatusForbidden, gin.H{"error": "insufficient permissions"})
			c.Abort()
			return
		}

		c.Next()
	}
}

func RequireAdmin() gin.HandlerFunc {
	return func(c *gin.Context) {
		role, exists := c.Get(string(UserRoleKey))
		if !exists {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
			c.Abort()
			return
		}

		userRole := role.(storage.UserRole)
		if userRole != storage.RoleAdmin {
			c.JSON(http.StatusForbidden, gin.H{"error": "admin role required"})
			c.Abort()
			return
		}

		c.Next()
	}
}

func GetCurrentUserID(c *gin.Context) int64 {
	userID, _ := c.Get(string(UserIDKey))
	return userID.(int64)
}

func GetCurrentUserRole(c *gin.Context) storage.UserRole {
	role, _ := c.Get(string(UserRoleKey))
	return role.(storage.UserRole)
}

func IsAgentOrAdmin(c *gin.Context) bool {
	role := GetCurrentUserRole(c)
	return role == storage.RoleAgent || role == storage.RoleAdmin
}
