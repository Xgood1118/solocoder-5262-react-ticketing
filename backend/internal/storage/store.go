package storage

import "time"

type UserRole string

const (
	RoleCustomer UserRole = "customer"
	RoleAgent    UserRole = "agent"
	RoleAdmin    UserRole = "admin"
)

type UserStatus string

const (
	StatusOnline  UserStatus = "online"
	StatusOffline UserStatus = "offline"
	StatusAway    UserStatus = "away"
)

type User struct {
	ID        int64      `json:"id"`
	Name      string     `json:"name"`
	Email     string     `json:"email"`
	Role      UserRole   `json:"role"`
	Avatar    string     `json:"avatar"`
	Status    UserStatus `json:"status"`
	CreatedAt time.Time  `json:"created_at"`
}

type TicketPriority string

const (
	PriorityP0 TicketPriority = "P0"
	PriorityP1 TicketPriority = "P1"
	PriorityP2 TicketPriority = "P2"
	PriorityP3 TicketPriority = "P3"
)

type TicketStatus string

const (
	StatusNew     TicketStatus = "new"
	StatusOpen    TicketStatus = "open"
	StatusPending TicketStatus = "pending"
	StatusSolved  TicketStatus = "solved"
	StatusClosed  TicketStatus = "closed"
)

type Ticket struct {
	ID             int64          `json:"id"`
	Title          string         `json:"title"`
	Description    string         `json:"description"`
	Priority       TicketPriority `json:"priority"`
	Status         TicketStatus   `json:"status"`
	CustomerID     int64          `json:"customer_id"`
	CustomerName   string         `json:"customer_name"`
	AgentID        int64          `json:"agent_id"`
	AgentName      string         `json:"agent_name"`
	Category       string         `json:"category"`
	Tags           []string       `json:"tags"`
	CreatedAt      time.Time      `json:"created_at"`
	UpdatedAt      time.Time      `json:"updated_at"`
	ResolvedAt     *time.Time     `json:"resolved_at"`
	ClosedAt       *time.Time     `json:"closed_at"`
	FirstResponseAt *time.Time    `json:"first_response_at"`
	SlaResponseDue int64          `json:"sla_response_due"`
	AttachmentIDs  []string       `json:"attachment_ids"`
}

type Comment struct {
	ID             int64    `json:"id"`
	TicketID       int64    `json:"ticket_id"`
	AuthorID       int64    `json:"author_id"`
	AuthorName     string   `json:"author_name"`
	Body           string   `json:"body"`
	IsInternal     bool     `json:"is_internal"`
	AttachmentIDs  []string `json:"attachment_ids"`
	CreatedAt      time.Time `json:"created_at"`
}

type Template struct {
	ID        int64     `json:"id"`
	Title     string    `json:"title"`
	Body      string    `json:"body"`
	Category  string    `json:"category"`
	CreatedAt time.Time `json:"created_at"`
}

type AgentStats struct {
	AgentID          int64   `json:"agent_id"`
	AgentName        string  `json:"agent_name"`
	ResolvedCount    int     `json:"resolved_count"`
	NewCount         int     `json:"new_count"`
	AvgResolutionMin float64 `json:"avg_resolution_min"`
	SlaAchieved      int     `json:"sla_achieved"`
	SlaTotal         int     `json:"sla_total"`
}

type DailyStats struct {
	Date               string              `json:"date"`
	NewCount           int                 `json:"new_count"`
	ResolvedCount      int                 `json:"resolved_count"`
	ClosedCount        int                 `json:"closed_count"`
	AvgResolutionMinutes float64           `json:"avg_resolution_minutes"`
	SlaAchievedCount   int                 `json:"sla_achieved_count"`
	SlaTotalCount      int                 `json:"sla_total_count"`
	PerAgent           map[int64]AgentStats `json:"per_agent"`
}

type TicketListFilter struct {
	Status     []TicketStatus
	Priority   []TicketPriority
	CustomerID int64
	AgentID    int64
	Category   string
	Query      string
}

type Pagination struct {
	Page     int
	PageSize int
}

type TicketListResult struct {
	Tickets  []*Ticket
	Total    int64
	Page     int
	PageSize int
}

type Store interface {
	GetUser(id int64) (*User, error)
	ListUsers(role UserRole) ([]*User, error)
	CreateUser(user *User) error
	UpdateUserStatus(id int64, status UserStatus) error
	GetTicket(id int64) (*Ticket, error)
	ListTickets(filter TicketListFilter, page Pagination, sort string) (*TicketListResult, error)
	CreateTicket(ticket *Ticket) error
	UpdateTicket(ticket *Ticket) error
	GetComments(ticketID int64) ([]*Comment, error)
	CreateComment(comment *Comment) error
	GetTemplate(id int64) (*Template, error)
	ListTemplates(category string) ([]*Template, error)
	CreateTemplate(template *Template) error
	GetDailyStats(startDate, endDate string) ([]*DailyStats, error)
	UpsertDailyStats(stats *DailyStats) error
	GetAgentStats(startDate, endDate string) ([]*AgentStats, error)
	ListOnlineAgents() ([]*User, error)
	GetAgentOpenTicketCount(agentID int64) (int, error)
	Save() error
	Load() error
	Close()
}
