package storage

import (
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"
)

var (
	ErrNotFound = errors.New("not found")
)

type MemoryStore struct {
	mu            sync.RWMutex
	idGen         *IDGenerator
	users         map[int64]*User
	tickets       map[int64]*Ticket
	comments      map[int64][]*Comment
	templates     map[int64]*Template
	dailyStats    map[string]*DailyStats
	dataFilePath  string
	saveTicker    *time.Ticker
	stopSaveChan  chan struct{}
}

func NewMemoryStore(dataDir string) (*MemoryStore, error) {
	idGen, err := NewIDGenerator(1)
	if err != nil {
		return nil, err
	}

	if err := os.MkdirAll(dataDir, 0755); err != nil {
		return nil, err
	}

	dataFilePath := filepath.Join(dataDir, "data.json")

	store := &MemoryStore{
		idGen:        idGen,
		users:        make(map[int64]*User),
		tickets:      make(map[int64]*Ticket),
		comments:     make(map[int64][]*Comment),
		templates:    make(map[int64]*Template),
		dailyStats:   make(map[string]*DailyStats),
		dataFilePath: dataFilePath,
		stopSaveChan: make(chan struct{}),
	}

	if err := store.Load(); err != nil && !os.IsNotExist(err) {
		return nil, err
	}

	if len(store.users) == 0 {
		store.initSeedData()
	}

	store.startAutoSave()

	return store, nil
}

func (s *MemoryStore) initSeedData() {
	now := time.Now()

	admin := &User{
		ID:        s.idGen.Generate(),
		Name:      "Admin",
		Email:     "admin@example.com",
		Role:      RoleAdmin,
		Avatar:    "",
		Status:    StatusOnline,
		CreatedAt: now,
	}
	s.users[admin.ID] = admin

	agent1 := &User{
		ID:        s.idGen.Generate(),
		Name:      "Alice Wang",
		Email:     "alice@example.com",
		Role:      RoleAgent,
		Avatar:    "",
		Status:    StatusOnline,
		CreatedAt: now,
	}
	s.users[agent1.ID] = agent1

	agent2 := &User{
		ID:        s.idGen.Generate(),
		Name:      "Bob Chen",
		Email:     "bob@example.com",
		Role:      RoleAgent,
		Avatar:    "",
		Status:    StatusOnline,
		CreatedAt: now,
	}
	s.users[agent2.ID] = agent2

	customer1 := &User{
		ID:        s.idGen.Generate(),
		Name:      "Customer One",
		Email:     "customer1@example.com",
		Role:      RoleCustomer,
		Avatar:    "",
		Status:    StatusOnline,
		CreatedAt: now,
	}
	s.users[customer1.ID] = customer1

	customer2 := &User{
		ID:        s.idGen.Generate(),
		Name:      "Customer Two",
		Email:     "customer2@example.com",
		Role:      RoleCustomer,
		Avatar:    "",
		Status:    StatusOffline,
		CreatedAt: now,
	}
	s.users[customer2.ID] = customer2

	templates := []*Template{
		{
			ID:        s.idGen.Generate(),
			Title:     "Greeting",
			Body:      "Hello! Thank you for contacting us. How can we help you today?",
			Category:  "general",
			CreatedAt: now,
		},
		{
			ID:        s.idGen.Generate(),
			Title:     "Password Reset",
			Body:      "Please follow these steps to reset your password...",
			Category:  "account",
			CreatedAt: now,
		},
		{
			ID:        s.idGen.Generate(),
			Title:     "Refund Request",
			Body:      "We've received your refund request. It will be processed within 3-5 business days.",
			Category:  "billing",
			CreatedAt: now,
		},
	}
	for _, t := range templates {
		s.templates[t.ID] = t
	}
}

func (s *MemoryStore) startAutoSave() {
	s.saveTicker = time.NewTicker(30 * time.Second)
	go func() {
		for {
			select {
			case <-s.saveTicker.C:
				s.Save()
			case <-s.stopSaveChan:
				return
			}
		}
	}()
}

func (s *MemoryStore) Close() {
	if s.saveTicker != nil {
		s.saveTicker.Stop()
	}
	close(s.stopSaveChan)
	s.Save()
}

type storeData struct {
	Users      map[int64]*User      `json:"users"`
	Tickets    map[int64]*Ticket    `json:"tickets"`
	Comments   map[int64][]*Comment `json:"comments"`
	Templates  map[int64]*Template  `json:"templates"`
	DailyStats map[string]*DailyStats `json:"daily_stats"`
}

func (s *MemoryStore) Save() error {
	s.mu.RLock()
	defer s.mu.RUnlock()

	data := storeData{
		Users:      s.users,
		Tickets:    s.tickets,
		Comments:   s.comments,
		Templates:  s.templates,
		DailyStats: s.dailyStats,
	}

	jsonData, err := json.MarshalIndent(data, "", "  ")
	if err != nil {
		return err
	}

	tmpPath := s.dataFilePath + ".tmp"
	if err := os.WriteFile(tmpPath, jsonData, 0644); err != nil {
		return err
	}

	return os.Rename(tmpPath, s.dataFilePath)
}

func (s *MemoryStore) Load() error {
	s.mu.Lock()
	defer s.mu.Unlock()

	if _, err := os.Stat(s.dataFilePath); os.IsNotExist(err) {
		return err
	}

	data, err := os.ReadFile(s.dataFilePath)
	if err != nil {
		return err
	}

	var storeData storeData
	if err := json.Unmarshal(data, &storeData); err != nil {
		return err
	}

	s.users = storeData.Users
	s.tickets = storeData.Tickets
	s.comments = storeData.Comments
	s.templates = storeData.Templates
	s.dailyStats = storeData.DailyStats

	if s.users == nil {
		s.users = make(map[int64]*User)
	}
	if s.tickets == nil {
		s.tickets = make(map[int64]*Ticket)
	}
	if s.comments == nil {
		s.comments = make(map[int64][]*Comment)
	}
	if s.templates == nil {
		s.templates = make(map[int64]*Template)
	}
	if s.dailyStats == nil {
		s.dailyStats = make(map[string]*DailyStats)
	}

	return nil
}

func (s *MemoryStore) NewID() int64 {
	return s.idGen.Generate()
}

func (s *MemoryStore) GetUser(id int64) (*User, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	user, ok := s.users[id]
	if !ok {
		return nil, ErrNotFound
	}
	return user, nil
}

func (s *MemoryStore) ListUsers(role UserRole) ([]*User, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	var users []*User
	for _, u := range s.users {
		if role == "" || u.Role == role {
			users = append(users, u)
		}
	}

	sort.Slice(users, func(i, j int) bool {
		return users[i].ID < users[j].ID
	})

	return users, nil
}

func (s *MemoryStore) CreateUser(user *User) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	if user.ID == 0 {
		user.ID = s.idGen.Generate()
	}
	s.users[user.ID] = user
	return nil
}

func (s *MemoryStore) UpdateUserStatus(id int64, status UserStatus) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	user, ok := s.users[id]
	if !ok {
		return ErrNotFound
	}
	user.Status = status
	return nil
}

func (s *MemoryStore) GetTicket(id int64) (*Ticket, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	ticket, ok := s.tickets[id]
	if !ok {
		return nil, ErrNotFound
	}
	return ticket, nil
}

func (s *MemoryStore) ListTickets(filter TicketListFilter, page Pagination, sortBy string) (*TicketListResult, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	var tickets []*Ticket
	for _, t := range s.tickets {
		if len(filter.Status) > 0 {
			found := false
			for _, st := range filter.Status {
				if t.Status == st {
					found = true
					break
				}
			}
			if !found {
				continue
			}
		}

		if len(filter.Priority) > 0 {
			found := false
			for _, p := range filter.Priority {
				if t.Priority == p {
					found = true
					break
				}
			}
			if !found {
				continue
			}
		}

		if filter.CustomerID != 0 && t.CustomerID != filter.CustomerID {
			continue
		}

		if filter.AgentID != 0 && t.AgentID != filter.AgentID {
			continue
		}

		if filter.Category != "" && t.Category != filter.Category {
			continue
		}

		if filter.Query != "" {
			q := strings.ToLower(filter.Query)
			if !strings.Contains(strings.ToLower(t.Title), q) &&
				!strings.Contains(strings.ToLower(t.Description), q) {
				continue
			}
		}

		tickets = append(tickets, t)
	}

	switch sortBy {
	case "created_at_desc":
		sort.Slice(tickets, func(i, j int) bool {
			return tickets[i].CreatedAt.After(tickets[j].CreatedAt)
		})
	case "created_at_asc":
		sort.Slice(tickets, func(i, j int) bool {
			return tickets[i].CreatedAt.Before(tickets[j].CreatedAt)
		})
	case "priority":
		priorityOrder := map[TicketPriority]int{
			PriorityP0: 0,
			PriorityP1: 1,
			PriorityP2: 2,
			PriorityP3: 3,
		}
		sort.Slice(tickets, func(i, j int) bool {
			return priorityOrder[tickets[i].Priority] < priorityOrder[tickets[j].Priority]
		})
	default:
		sort.Slice(tickets, func(i, j int) bool {
			return tickets[i].CreatedAt.After(tickets[j].CreatedAt)
		})
	}

	total := int64(len(tickets))

	if page.Page <= 0 {
		page.Page = 1
	}
	if page.PageSize <= 0 {
		page.PageSize = 20
	}

	start := (page.Page - 1) * page.PageSize
	end := start + page.PageSize

	if start >= len(tickets) {
		return &TicketListResult{
			Tickets:  []*Ticket{},
			Total:    total,
			Page:     page.Page,
			PageSize: page.PageSize,
		}, nil
	}

	if end > len(tickets) {
		end = len(tickets)
	}

	return &TicketListResult{
		Tickets:  tickets[start:end],
		Total:    total,
		Page:     page.Page,
		PageSize: page.PageSize,
	}, nil
}

func (s *MemoryStore) CreateTicket(ticket *Ticket) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	if ticket.ID == 0 {
		ticket.ID = s.idGen.Generate()
	}
	now := time.Now()
	ticket.CreatedAt = now
	ticket.UpdatedAt = now
	s.tickets[ticket.ID] = ticket
	return nil
}

func (s *MemoryStore) UpdateTicket(ticket *Ticket) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	if _, ok := s.tickets[ticket.ID]; !ok {
		return ErrNotFound
	}
	ticket.UpdatedAt = time.Now()
	s.tickets[ticket.ID] = ticket
	return nil
}

func (s *MemoryStore) GetComments(ticketID int64) ([]*Comment, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	comments, ok := s.comments[ticketID]
	if !ok {
		return []*Comment{}, nil
	}

	result := make([]*Comment, len(comments))
	copy(result, comments)

	sort.Slice(result, func(i, j int) bool {
		return result[i].CreatedAt.Before(result[j].CreatedAt)
	})

	return result, nil
}

func (s *MemoryStore) CreateComment(comment *Comment) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	if comment.ID == 0 {
		comment.ID = s.idGen.Generate()
	}
	comment.CreatedAt = time.Now()
	s.comments[comment.TicketID] = append(s.comments[comment.TicketID], comment)
	return nil
}

func (s *MemoryStore) GetTemplate(id int64) (*Template, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	template, ok := s.templates[id]
	if !ok {
		return nil, ErrNotFound
	}
	return template, nil
}

func (s *MemoryStore) ListTemplates(category string) ([]*Template, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	var templates []*Template
	for _, t := range s.templates {
		if category == "" || t.Category == category {
			templates = append(templates, t)
		}
	}

	sort.Slice(templates, func(i, j int) bool {
		return templates[i].CreatedAt.After(templates[j].CreatedAt)
	})

	return templates, nil
}

func (s *MemoryStore) CreateTemplate(template *Template) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	if template.ID == 0 {
		template.ID = s.idGen.Generate()
	}
	template.CreatedAt = time.Now()
	s.templates[template.ID] = template
	return nil
}

func (s *MemoryStore) GetDailyStats(startDate, endDate string) ([]*DailyStats, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	var stats []*DailyStats
	for date, ds := range s.dailyStats {
		if startDate != "" && date < startDate {
			continue
		}
		if endDate != "" && date > endDate {
			continue
		}
		stats = append(stats, ds)
	}

	sort.Slice(stats, func(i, j int) bool {
		return stats[i].Date < stats[j].Date
	})

	return stats, nil
}

func (s *MemoryStore) UpsertDailyStats(stats *DailyStats) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	s.dailyStats[stats.Date] = stats
	return nil
}

func (s *MemoryStore) GetAgentStats(startDate, endDate string) ([]*AgentStats, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	agentMap := make(map[int64]*AgentStats)

	for _, ds := range s.dailyStats {
		if startDate != "" && ds.Date < startDate {
			continue
		}
		if endDate != "" && ds.Date > endDate {
			continue
		}

		for agentID, as := range ds.PerAgent {
			if _, ok := agentMap[agentID]; !ok {
				user, _ := s.users[agentID]
				name := ""
				if user != nil {
					name = user.Name
				}
				agentMap[agentID] = &AgentStats{
					AgentID:   agentID,
					AgentName: name,
				}
			}

			am := agentMap[agentID]
			am.ResolvedCount += as.ResolvedCount
			am.NewCount += as.NewCount
			am.SlaAchieved += as.SlaAchieved
			am.SlaTotal += as.SlaTotal
			if as.AvgResolutionMin > 0 {
				if am.AvgResolutionMin == 0 {
					am.AvgResolutionMin = as.AvgResolutionMin
				} else {
					am.AvgResolutionMin = (am.AvgResolutionMin + as.AvgResolutionMin) / 2
				}
			}
		}
	}

	var result []*AgentStats
	for _, as := range agentMap {
		result = append(result, as)
	}

	sort.Slice(result, func(i, j int) bool {
		return result[i].ResolvedCount > result[j].ResolvedCount
	})

	return result, nil
}

func (s *MemoryStore) ListOnlineAgents() ([]*User, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	var agents []*User
	for _, u := range s.users {
		if u.Role == RoleAgent && u.Status == StatusOnline {
			agents = append(agents, u)
		}
	}
	return agents, nil
}

func (s *MemoryStore) GetAgentOpenTicketCount(agentID int64) (int, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	count := 0
	for _, t := range s.tickets {
		if t.AgentID == agentID &&
			t.Status != StatusSolved &&
			t.Status != StatusClosed {
			count++
		}
	}
	return count, nil
}

func (s *MemoryStore) GetAllTickets() []*Ticket {
	s.mu.RLock()
	defer s.mu.RUnlock()

	var tickets []*Ticket
	for _, t := range s.tickets {
		tickets = append(tickets, t)
	}
	return tickets
}

func TicketDateKey(t time.Time) string {
	return fmt.Sprintf("%04d-%02d-%02d", t.Year(), t.Month(), t.Day())
}
