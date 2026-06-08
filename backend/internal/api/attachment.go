package api

import (
	"io"
	"net/http"
	"os"
	"path/filepath"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type AttachmentHandler struct {
	uploadDir string
}

func NewAttachmentHandler(uploadDir string) *AttachmentHandler {
	return &AttachmentHandler{
		uploadDir: uploadDir,
	}
}

type UploadResponse struct {
	ID       string `json:"id"`
	Filename string `json:"filename"`
	Size     int64  `json:"size"`
	URL      string `json:"url"`
}

func (h *AttachmentHandler) Upload(c *gin.Context) {
	file, header, err := c.Request.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "no file provided"})
		return
	}
	defer file.Close()

	if err := os.MkdirAll(h.uploadDir, 0755); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to create upload directory"})
		return
	}

	fileID := uuid.New().String()
	ext := filepath.Ext(header.Filename)
	savedName := fileID + ext
	filePath := filepath.Join(h.uploadDir, savedName)

	out, err := os.Create(filePath)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to save file"})
		return
	}
	defer out.Close()

	size, err := io.Copy(out, file)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to save file"})
		return
	}

	response := UploadResponse{
		ID:       savedName,
		Filename: header.Filename,
		Size:     size,
		URL:      "/api/attachments/" + savedName,
	}

	c.JSON(http.StatusCreated, response)
}

func (h *AttachmentHandler) Download(c *gin.Context) {
	id := c.Param("id")
	if id == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "attachment ID is required"})
		return
	}

	filePath := filepath.Join(h.uploadDir, id)
	if _, err := os.Stat(filePath); os.IsNotExist(err) {
		c.JSON(http.StatusNotFound, gin.H{"error": "attachment not found"})
		return
	}

	c.File(filePath)
}

func (h *AttachmentHandler) RegisterRoutes(r *gin.RouterGroup, authMiddleware gin.HandlerFunc) {
	attachments := r.Group("/attachments")
	{
		attachments.GET("/:id", h.Download)
		attachments.POST("", authMiddleware, h.Upload)
	}
}
