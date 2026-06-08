package domain

import (
	"errors"
	"fmt"

	"ticketing/internal/notify"
	"ticketing/internal/storage"
)

type CommentService struct {
	store      storage.Store
	notifier   *notify.EmailNotifier
	wsNotifier notify.WSNotifier
}

func NewCommentService(store storage.Store, notifier *notify.EmailNotifier, wsNotifier notify.WSNotifier) *CommentService {
	return &CommentService{
		store:      store,
		notifier:   notifier,
		wsNotifier: wsNotifier,
	}
}

func (s *CommentService) GetComments(ticketID int64, isAgent bool) ([]*storage.Comment, error) {
	comments, err := s.store.GetComments(ticketID)
	if err != nil {
		return nil, err
	}

	if !isAgent {
		filtered := make([]*storage.Comment, 0, len(comments))
		for _, c := range comments {
			if !c.IsInternal {
				filtered = append(filtered, c)
			}
		}
		return filtered, nil
	}

	return comments, nil
}

func (s *CommentService) AddComment(ticketID int64, authorID int64, body string, attachmentIDs []string) (*storage.Comment, error) {
	if body == "" {
		return nil, errors.New("comment body is required")
	}

	ticket, err := s.store.GetTicket(ticketID)
	if err != nil {
		return nil, fmt.Errorf("ticket not found: %w", err)
	}

	author, err := s.store.GetUser(authorID)
	if err != nil {
		return nil, fmt.Errorf("author not found: %w", err)
	}

	comment := &storage.Comment{
		TicketID:      ticketID,
		AuthorID:      authorID,
		AuthorName:    author.Name,
		Body:          body,
		IsInternal:    false,
		AttachmentIDs: attachmentIDs,
	}

	if err := s.store.CreateComment(comment); err != nil {
		return nil, err
	}

	if author.Role == storage.RoleAgent || author.Role == storage.RoleAdmin {
		if ticket.FirstResponseAt == nil {
			now := comment.CreatedAt
			ticket.FirstResponseAt = &now
			s.store.UpdateTicket(ticket)
		}

		customer, _ := s.store.GetUser(ticket.CustomerID)
		if customer != nil {
			s.notifier.NotifyNewComment(ticketID, customer.Email, author.Name)
		}
	} else {
		if ticket.Status == storage.StatusPending {
			ticket.Status = storage.StatusOpen
			s.store.UpdateTicket(ticket)
		}

		if ticket.AgentID != 0 {
			agent, _ := s.store.GetUser(ticket.AgentID)
			if agent != nil {
				s.notifier.NotifyNewComment(ticketID, agent.Email, author.Name)
			}
		}
	}

	if s.wsNotifier != nil {
		s.wsNotifier.BroadcastTicketUpdate(ticket)
	}

	return comment, nil
}

func (s *CommentService) AddInternalComment(ticketID int64, authorID int64, body string, attachmentIDs []string) (*storage.Comment, error) {
	if body == "" {
		return nil, errors.New("comment body is required")
	}

	ticket, err := s.store.GetTicket(ticketID)
	if err != nil {
		return nil, fmt.Errorf("ticket not found: %w", err)
	}

	author, err := s.store.GetUser(authorID)
	if err != nil {
		return nil, fmt.Errorf("author not found: %w", err)
	}

	if author.Role != storage.RoleAgent && author.Role != storage.RoleAdmin {
		return nil, errors.New("only agents can add internal comments")
	}

	comment := &storage.Comment{
		TicketID:      ticketID,
		AuthorID:      authorID,
		AuthorName:    author.Name,
		Body:          body,
		IsInternal:    true,
		AttachmentIDs: attachmentIDs,
	}

	if err := s.store.CreateComment(comment); err != nil {
		return nil, err
	}

	if ticket.FirstResponseAt == nil {
		now := comment.CreatedAt
		ticket.FirstResponseAt = &now
	}
	ticket.UpdatedAt = comment.CreatedAt
	if err := s.store.UpdateTicket(ticket); err != nil {
		return nil, err
	}

	if s.wsNotifier != nil {
		s.wsNotifier.BroadcastTicketUpdate(ticket)
	}

	return comment, nil
}
