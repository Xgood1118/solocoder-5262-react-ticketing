package notify

import (
	"log"
	"sync"
	"time"

	"ticketing/internal/storage"
)

type SLAMonitor struct {
	store       storage.Store
	notifier    *EmailNotifier
	wsNotifier  WSNotifier
	ticker      *time.Ticker
	stopChan    chan struct{}
	mu          sync.Mutex
	notified    map[int64]bool
	logger      *log.Logger
}

type WSNotifier interface {
	BroadcastTicketUpdate(ticket *storage.Ticket)
}

func NewSLAMonitor(store storage.Store, notifier *EmailNotifier, wsNotifier WSNotifier) *SLAMonitor {
	return &SLAMonitor{
		store:      store,
		notifier:   notifier,
		wsNotifier: wsNotifier,
		ticker:     time.NewTicker(1 * time.Minute),
		stopChan:   make(chan struct{}),
		notified:   make(map[int64]bool),
		logger:     log.New(log.Writer(), "[SLA Monitor] ", log.LstdFlags),
	}
}

func (m *SLAMonitor) Start() {
	m.logger.Println("Starting SLA monitor")
	go m.run()
}

func (m *SLAMonitor) Stop() {
	m.logger.Println("Stopping SLA monitor")
	if m.ticker != nil {
		m.ticker.Stop()
	}
	close(m.stopChan)
}

func (m *SLAMonitor) run() {
	for {
		select {
		case <-m.ticker.C:
			m.checkSLAs()
		case <-m.stopChan:
			return
		}
	}
}

func (m *SLAMonitor) checkSLAs() {
	m.logger.Println("Checking SLA deadlines")

	filter := storage.TicketListFilter{
		Status: []storage.TicketStatus{
			storage.StatusNew,
			storage.StatusOpen,
			storage.StatusPending,
		},
	}

	page := storage.Pagination{
		Page:     1,
		PageSize: 1000,
	}

	result, err := m.store.ListTickets(filter, page, "created_at_desc")
	if err != nil {
		m.logger.Printf("Error listing tickets: %v", err)
		return
	}

	now := time.Now().Unix()

	for _, ticket := range result.Tickets {
		if ticket.SlaResponseDue == 0 {
			continue
		}

		if ticket.FirstResponseAt != nil {
			continue
		}

		if int64(now) >= ticket.SlaResponseDue {
			m.mu.Lock()
			if m.notified[ticket.ID] {
				m.mu.Unlock()
				continue
			}
			m.notified[ticket.ID] = true
			m.mu.Unlock()

			m.handleSLABreach(ticket)
		}
	}
}

func (m *SLAMonitor) handleSLABreach(ticket *storage.Ticket) {
	m.logger.Printf("SLA breach detected for ticket #%d (priority: %s)", ticket.ID, ticket.Priority)

	if ticket.AgentID != 0 {
		agent, err := m.store.GetUser(ticket.AgentID)
		if err == nil && agent != nil {
			m.notifier.NotifySLAWarning(ticket.ID, agent.Email, string(ticket.Priority))
		}
	}

	if m.wsNotifier != nil {
		m.wsNotifier.BroadcastTicketUpdate(ticket)
	}
}

func (m *SLAMonitor) ResetNotification(ticketID int64) {
	m.mu.Lock()
	defer m.mu.Unlock()
	delete(m.notified, ticketID)
}

func CalculateSLADue(priority storage.TicketPriority, createdAt time.Time) int64 {
	var hours time.Duration

	switch priority {
	case storage.PriorityP0:
		hours = 2 * time.Hour
	case storage.PriorityP1:
		hours = 8 * time.Hour
	case storage.PriorityP2:
		hours = 24 * time.Hour
	case storage.PriorityP3:
		hours = 72 * time.Hour
	default:
		hours = 24 * time.Hour
	}

	return createdAt.Add(hours).Unix()
}

func CheckSLAStatus(ticket *storage.Ticket) string {
	if ticket.FirstResponseAt != nil {
		return "responded"
	}

	if ticket.SlaResponseDue == 0 {
		return "unknown"
	}

	now := time.Now().Unix()
	remaining := ticket.SlaResponseDue - int64(now)

	if remaining <= 0 {
		return "breached"
	}

	if remaining < 3600 {
		return "warning"
	}

	return "ok"
}
