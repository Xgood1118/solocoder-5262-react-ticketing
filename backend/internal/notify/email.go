package notify

import (
	"fmt"
	"log"
	"sync"
	"time"
)

type EmailNotifier struct {
	mu     sync.Mutex
	queue  []*Email
	logger *log.Logger
}

type Email struct {
	To      string
	Subject string
	Body    string
	Type    string
}

func NewEmailNotifier() *EmailNotifier {
	return &EmailNotifier{
		queue:  make([]*Email, 0),
		logger: log.New(log.Writer(), "[Email] ", log.LstdFlags),
	}
}

func (n *EmailNotifier) Send(email *Email) error {
	return n.sendWithRetry(email, 3)
}

func (n *EmailNotifier) sendWithRetry(email *Email, maxRetries int) error {
	var lastErr error
	backoff := 1 * time.Second

	for i := 0; i < maxRetries; i++ {
		err := n.sendMock(email)
		if err == nil {
			return nil
		}
		lastErr = err

		if i < maxRetries-1 {
			time.Sleep(backoff)
			backoff *= 2
		}
	}

	return fmt.Errorf("failed after %d retries: %w", maxRetries, lastErr)
}

func (n *EmailNotifier) sendMock(email *Email) error {
	n.mu.Lock()
	defer n.mu.Unlock()

	n.logger.Printf("Sending email to=%s subject=%s type=%s", email.To, email.Subject, email.Type)
	n.logger.Printf("Body: %s", truncate(email.Body, 100))

	return nil
}

func truncate(s string, maxLen int) string {
	if len(s) <= maxLen {
		return s
	}
	return s[:maxLen] + "..."
}

func (n *EmailNotifier) NotifyTicketCreated(ticketID int64, customerEmail string, title string) {
	email := &Email{
		To:      customerEmail,
		Subject: fmt.Sprintf("Ticket #%d Created: %s", ticketID, title),
		Body:    fmt.Sprintf("Your ticket has been created successfully. We will respond shortly.\n\nTicket ID: #%d\nTitle: %s", ticketID, title),
		Type:    "ticket_created",
	}
	go n.Send(email)
}

func (n *EmailNotifier) NotifyTicketStatusChanged(ticketID int64, userEmail string, status string) {
	email := &Email{
		To:      userEmail,
		Subject: fmt.Sprintf("Ticket #%d Status Updated", ticketID),
		Body:    fmt.Sprintf("Ticket #%d status has been updated to: %s", ticketID, status),
		Type:    "status_changed",
	}
	go n.Send(email)
}

func (n *EmailNotifier) NotifySLAWarning(ticketID int64, agentEmail string, priority string) {
	email := &Email{
		To:      agentEmail,
		Subject: fmt.Sprintf("SLA WARNING: Ticket #%d Priority %s", ticketID, priority),
		Body:    fmt.Sprintf("Ticket #%d is approaching or has exceeded its SLA deadline. Please review immediately.", ticketID),
		Type:    "sla_warning",
	}
	go n.Send(email)
}

func (n *EmailNotifier) NotifyTicketTransferred(ticketID int64, fromAgentEmail, toAgentEmail string) {
	email := &Email{
		To:      toAgentEmail,
		Subject: fmt.Sprintf("Ticket #%d Transferred to You", ticketID),
		Body:    fmt.Sprintf("Ticket #%d has been transferred to you. Please review and take appropriate action.", ticketID),
		Type:    "ticket_transferred",
	}
	go n.Send(email)
}

func (n *EmailNotifier) NotifyNewComment(ticketID int64, userEmail string, authorName string) {
	email := &Email{
		To:      userEmail,
		Subject: fmt.Sprintf("New Comment on Ticket #%d", ticketID),
		Body:    fmt.Sprintf("%s has added a new comment to ticket #%d.", authorName, ticketID),
		Type:    "new_comment",
	}
	go n.Send(email)
}
