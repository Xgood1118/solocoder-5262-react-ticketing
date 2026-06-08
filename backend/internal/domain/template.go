package domain

import (
	"errors"

	"ticketing/internal/storage"
)

type TemplateService struct {
	store storage.Store
}

func NewTemplateService(store storage.Store) *TemplateService {
	return &TemplateService{
		store: store,
	}
}

func (s *TemplateService) GetTemplate(id int64) (*storage.Template, error) {
	return s.store.GetTemplate(id)
}

func (s *TemplateService) ListTemplates(category string) ([]*storage.Template, error) {
	return s.store.ListTemplates(category)
}

func (s *TemplateService) CreateTemplate(title, body, category string) (*storage.Template, error) {
	if title == "" {
		return nil, errors.New("title is required")
	}
	if body == "" {
		return nil, errors.New("body is required")
	}

	template := &storage.Template{
		Title:    title,
		Body:     body,
		Category: category,
	}

	if err := s.store.CreateTemplate(template); err != nil {
		return nil, err
	}

	return template, nil
}
