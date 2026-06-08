package main

import (
	"log"
	"os"
	"os/signal"
	"path/filepath"
	"syscall"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"ticketing/internal/api"
	"ticketing/internal/domain"
	"ticketing/internal/middleware"
	"ticketing/internal/notify"
	"ticketing/internal/storage"
)

func main() {
	dataDir := filepath.Join(".", "data")
	attachmentDir := filepath.Join(dataDir, "attachments")

	if err := os.MkdirAll(attachmentDir, 0755); err != nil {
		log.Fatalf("Failed to create data directories: %v", err)
	}

	store, err := storage.NewMemoryStore(dataDir)
	if err != nil {
		log.Fatalf("Failed to initialize storage: %v", err)
	}
	defer store.Close()

	emailNotifier := notify.NewEmailNotifier()

	wsHub := api.NewWSHub()
	wsHub.Start()

	slaMonitor := notify.NewSLAMonitor(store, emailNotifier, wsHub)
	slaMonitor.Start()
	defer slaMonitor.Stop()

	ticketService := domain.NewTicketService(store, emailNotifier, wsHub)
	commentService := domain.NewCommentService(store, emailNotifier, wsHub)
	userService := domain.NewUserService(store)
	templateService := domain.NewTemplateService(store)
	statsService := domain.NewStatsService(store)

	ticketHandler := api.NewTicketHandler(ticketService)
	commentHandler := api.NewCommentHandler(commentService)
	userHandler := api.NewUserHandler(userService)
	templateHandler := api.NewTemplateHandler(templateService)
	statsHandler := api.NewStatsHandler(statsService)
	attachmentHandler := api.NewAttachmentHandler(attachmentDir)

	r := gin.Default()

	config := cors.DefaultConfig()
	config.AllowAllOrigins = true
	config.AllowHeaders = []string{"Origin", "Content-Type", "Accept", "X-User-ID", "X-User-Role", "Authorization"}
	config.AllowMethods = []string{"GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"}
	r.Use(cors.New(config))

	authMiddleware := middleware.AuthMiddleware()

	apiGroup := r.Group("/api")
	{
		userHandler.RegisterRoutes(apiGroup, authMiddleware)
		ticketHandler.RegisterRoutes(apiGroup, authMiddleware)
		commentHandler.RegisterRoutes(apiGroup, authMiddleware)
		templateHandler.RegisterRoutes(apiGroup, authMiddleware)
		statsHandler.RegisterRoutes(apiGroup, authMiddleware)
		attachmentHandler.RegisterRoutes(apiGroup, authMiddleware)
	}

	wsHub.RegisterRoutes(r)

	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{
			"status": "ok",
		})
	})

	go func() {
		log.Println("Starting server on :4293")
		if err := r.Run(":4293"); err != nil {
			log.Fatalf("Failed to start server: %v", err)
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	log.Println("Shutting down server...")
	log.Println("Server stopped")
}
