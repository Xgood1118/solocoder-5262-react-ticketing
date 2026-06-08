package domain

import (
	"errors"
	"fmt"
	"sync"
	"time"

	"ticketing/internal/notify"
	"ticketing/internal/storage"
)

var (
	ErrInvalidStatusTransition = errors.New("invalid status transition")
	ErrTicketNotFound          = errors.New("ticket not found")
	ErrNoAvailableAgent        = errors.New("no available agent")
	ErrInvalidTicketData       = errors.New("invalid ticket data")
)

type TicketService struct {
	store      storage.Store
	notifier   *notify.EmailNotifier
	wsNotifier notify.WSNotifier
	assignMu   sync.Mutex
}

func NewTicketService(store storage.Store, notifier *notify.EmailNotifier, wsNotifier notify.WSNotifier) *TicketService {
	return &TicketService{
		store:      store,
		notifier:   notifier,
		wsNotifier: wsNotifier,
	}
}

func (s *TicketService) GetTicket(id int64) (*storage.Ticket, error) {
	ticket, err := s.store.GetTicket(id)
	if err != nil {
		return nil, err
	}
	s.populateTicketUserNames(ticket)
	return ticket, nil
}

func (s *TicketService) ListTickets(filter storage.TicketListFilter, page storage.Pagination, sort string) (*storage.TicketListResult, error) {
	result, err := s.store.ListTickets(filter, page, sort)
	if err != nil {
		return nil, err
	}
	for _, ticket := range result.Tickets {
		s.populateTicketUserNames(ticket)
	}
	return result, nil
}

func (s *TicketService) populateTicketUserNames(ticket *storage.Ticket) {
	if customer, err := s.store.GetUser(ticket.CustomerID); err == nil {
		ticket.CustomerName = customer.Name
	}
	if ticket.AgentID > 0 {
		if agent, err := s.store.GetUser(ticket.AgentID); err == nil {
			ticket.AgentName = agent.Name
		}
	}
}

func (s *TicketService) CreateTicket(title, description string, priority storage.TicketPriority, customerID int64, category string, tags []string) (*storage.Ticket, error) {
	if title == "" {
		return nil, fmt.Errorf("%w: title is required", ErrInvalidTicketData)
	}
	if customerID == 0 {
		return nil, fmt.Errorf("%w: customer ID is required", ErrInvalidTicketData)
	}

	if priority == "" {
		priority = storage.PriorityP2
	}

	customer, err := s.store.GetUser(customerID)
	if err != nil {
		return nil, fmt.Errorf("invalid customer: %w", err)
	}

	now := time.Now()
	ticket := &storage.Ticket{
		Title:          title,
		Description:    description,
		Priority:       priority,
		Status:         storage.StatusNew,
		CustomerID:     customerID,
		CustomerName:   customer.Name,
		Category:       category,
		Tags:           tags,
		CreatedAt:      now,
		UpdatedAt:      now,
		SlaResponseDue: notify.CalculateSLADue(priority, now),
		AttachmentIDs:  []string{},
	}

	if err := s.store.CreateTicket(ticket); err != nil {
		return nil, err
	}

	s.notifier.NotifyTicketCreated(ticket.ID, customer.Email, ticket.Title)

	s.updateDailyStats(ticket, "new")

	if _, err := s.AutoAssign(ticket.ID); err != nil {
		fmt.Printf("auto assign failed: %v\n", err)
	}

	ticket, err = s.store.GetTicket(ticket.ID)
	if err != nil {
		return nil, err
	}
	s.populateTicketUserNames(ticket)

	if s.wsNotifier != nil {
		s.wsNotifier.BroadcastTicketUpdate(ticket)
	}

	return ticket, nil
}

func (s *TicketService) UpdateTicket(id int64, updates map[string]interface{}) (*storage.Ticket, error) {
	ticket, err := s.store.GetTicket(id)
	if err != nil {
		return nil, ErrTicketNotFound
	}

	if status, ok := updates["status"].(string); ok && status != "" {
		newStatus := storage.TicketStatus(status)
		if err := s.validateStatusTransition(ticket.Status, newStatus); err != nil {
			return nil, err
		}
		ticket.Status = newStatus
		now := time.Now()

		switch newStatus {
		case storage.StatusSolved:
			ticket.ResolvedAt = &now
		case storage.StatusClosed:
			ticket.ClosedAt = &now
		}

		customer, _ := s.store.GetUser(ticket.CustomerID)
		if customer != nil {
			s.notifier.NotifyTicketStatusChanged(ticket.ID, customer.Email, status)
		}

		if newStatus == storage.StatusSolved {
			s.updateDailyStats(ticket, "resolved")
		}
		if newStatus == storage.StatusClosed {
			s.updateDailyStats(ticket, "closed")
		}
	}

	if priority, ok := updates["priority"].(string); ok && priority != "" {
		ticket.Priority = storage.TicketPriority(priority)
		ticket.SlaResponseDue = notify.CalculateSLADue(ticket.Priority, ticket.CreatedAt)
	}

	if title, ok := updates["title"].(string); ok && title != "" {
		ticket.Title = title
	}

	if description, ok := updates["description"].(string); ok {
		ticket.Description = description
	}

	if category, ok := updates["category"].(string); ok {
		ticket.Category = category
	}

	if tags, ok := updates["tags"].([]string); ok {
		ticket.Tags = tags
	}

	if err := s.store.UpdateTicket(ticket); err != nil {
		return nil, err
	}

	if s.wsNotifier != nil {
		s.wsNotifier.BroadcastTicketUpdate(ticket)
	}

	return ticket, nil
}

func (s *TicketService) validateStatusTransition(current, new storage.TicketStatus) error {
	validTransitions := map[storage.TicketStatus][]storage.TicketStatus{
		storage.StatusNew:     {storage.StatusOpen},
		storage.StatusOpen:    {storage.StatusPending, storage.StatusSolved},
		storage.StatusPending: {storage.StatusOpen},
		storage.StatusSolved:  {storage.StatusOpen, storage.StatusClosed},
		storage.StatusClosed:  {},
	}

	validNext, ok := validTransitions[current]
	if !ok {
		return ErrInvalidStatusTransition
	}

	for _, s := range validNext {
		if s == new {
			return nil
		}
	}

	return fmt.Errorf("%w: cannot transition from %s to %s", ErrInvalidStatusTransition, current, new)
}

func (s *TicketService) AutoAssign(id int64) (*storage.Ticket, error) {
	s.assignMu.Lock()
	defer s.assignMu.Unlock()

	ticket, err := s.store.GetTicket(id)
	if err != nil {
		return nil, ErrTicketNotFound
	}

	if ticket.Status != storage.StatusNew {
		return nil, fmt.Errorf("can only assign new tickets, current status: %s", ticket.Status)
	}

	agents, err := s.store.ListOnlineAgents()
	if err != nil {
		return nil, err
	}

	if len(agents) == 0 {
		return nil, ErrNoAvailableAgent
	}

	var bestAgent *storage.User
	minTickets := -1

	for _, agent := range agents {
		count, err := s.store.GetAgentOpenTicketCount(agent.ID)
		if err != nil {
			continue
		}

		if minTickets == -1 || count < minTickets {
			minTickets = count
			bestAgent = agent
		}
	}

	if bestAgent == nil {
		return nil, ErrNoAvailableAgent
	}

	ticket.AgentID = bestAgent.ID
	ticket.Status = storage.StatusOpen
	now := time.Now()
	ticket.FirstResponseAt = &now

	if err := s.store.UpdateTicket(ticket); err != nil {
		return nil, err
	}

	s.notifier.NotifyTicketTransferred(ticket.ID, "", bestAgent.Email)

	if s.wsNotifier != nil {
		s.wsNotifier.BroadcastTicketUpdate(ticket)
	}

	return ticket, nil
}

func (s *TicketService) TransferTicket(id int64, toAgentID int64) (*storage.Ticket, error) {
	s.assignMu.Lock()
	defer s.assignMu.Unlock()

	ticket, err := s.store.GetTicket(id)
	if err != nil {
		return nil, ErrTicketNotFound
	}

	toAgent, err := s.store.GetUser(toAgentID)
	if err != nil {
		return nil, fmt.Errorf("target agent not found: %w", err)
	}

	if toAgent.Role != storage.RoleAgent && toAgent.Role != storage.RoleAdmin {
		return nil, errors.New("target user is not an agent")
	}

	oldAgentID := ticket.AgentID
	ticket.AgentID = toAgentID

	if ticket.Status == storage.StatusNew {
		ticket.Status = storage.StatusOpen
		now := time.Now()
		ticket.FirstResponseAt = &now
	}

	if err := s.store.UpdateTicket(ticket); err != nil {
		return nil, err
	}

	var oldAgentEmail string
	if oldAgentID != 0 {
		oldAgent, _ := s.store.GetUser(oldAgentID)
		if oldAgent != nil {
			oldAgentEmail = oldAgent.Email
		}
	}

	s.notifier.NotifyTicketTransferred(ticket.ID, oldAgentEmail, toAgent.Email)

	if s.wsNotifier != nil {
		s.wsNotifier.BroadcastTicketUpdate(ticket)
	}

	return ticket, nil
}

func (s *TicketService) updateDailyStats(ticket *storage.Ticket, action string) {
	dateKey := storage.TicketDateKey(time.Now())

	stats, _ := s.store.GetDailyStats(dateKey, dateKey)
	var dailyStats *storage.DailyStats

	if len(stats) > 0 {
		dailyStats = stats[0]
	} else {
		dailyStats = &storage.DailyStats{
			Date:     dateKey,
			PerAgent: make(map[int64]storage.AgentStats),
		}
	}

	if dailyStats.PerAgent == nil {
		dailyStats.PerAgent = make(map[int64]storage.AgentStats)
	}

	agentID := ticket.AgentID
	if agentID == 0 {
		agentID = -1
	}

	agentStats := dailyStats.PerAgent[agentID]
	agentStats.AgentID = agentID

	switch action {
	case "new":
		dailyStats.NewCount++
		agentStats.NewCount++
		dailyStats.SlaTotalCount++
		agentStats.SlaTotal++
	case "resolved":
		dailyStats.ResolvedCount++
		agentStats.ResolvedCount++
		if ticket.ResolvedAt != nil {
			resolutionTime := ticket.ResolvedAt.Sub(ticket.CreatedAt).Minutes()
			if dailyStats.AvgResolutionMinutes == 0 {
				dailyStats.AvgResolutionMinutes = resolutionTime
			} else {
				dailyStats.AvgResolutionMinutes =
					(dailyStats.AvgResolutionMinutes*float64(dailyStats.ResolvedCount-1) + resolutionTime) /
						float64(dailyStats.ResolvedCount)
			}
			agentStats.AvgResolutionMin = dailyStats.AvgResolutionMinutes
		}
		if ticket.FirstResponseAt != nil {
			firstResponseTime := ticket.FirstResponseAt.Sub(ticket.CreatedAt).Seconds()
			slaDue := float64(ticket.SlaResponseDue - ticket.CreatedAt.Unix())
			if firstResponseTime < slaDue {
				dailyStats.SlaAchievedCount++
				agentStats.SlaAchieved++
			}
		}
	case "closed":
		dailyStats.ClosedCount++
	}

	dailyStats.PerAgent[agentID] = agentStats
	s.store.UpsertDailyStats(dailyStats)
}
