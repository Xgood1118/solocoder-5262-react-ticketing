package domain

import (
	"time"

	"ticketing/internal/storage"
)

type StatsService struct {
	store storage.Store
}

type SummaryStats struct {
	TotalTickets      int64              `json:"total_tickets"`
	OpenTickets       int64              `json:"open_tickets"`
	PendingTickets    int64              `json:"pending_tickets"`
	SolvedTickets     int64              `json:"solved_tickets"`
	ClosedTickets     int64              `json:"closed_tickets"`
	NewToday          int64              `json:"new_today"`
	ResolvedToday     int64              `json:"resolved_today"`
	SlaAchievementRate float64           `json:"sla_achievement_rate"`
	PerPriority       map[string]int64   `json:"per_priority"`
	PerStatus         map[string]int64   `json:"per_status"`
}

func NewStatsService(store storage.Store) *StatsService {
	return &StatsService{
		store: store,
	}
}

func (s *StatsService) GetSummary() (*SummaryStats, error) {
	today := storage.TicketDateKey(time.Now())

	allFilter := storage.TicketListFilter{}
	allPage := storage.Pagination{Page: 1, PageSize: 10000}
	allResult, err := s.store.ListTickets(allFilter, allPage, "created_at_desc")
	if err != nil {
		return nil, err
	}

	summary := &SummaryStats{
		TotalTickets: allResult.Total,
		PerPriority:  make(map[string]int64),
		PerStatus:    make(map[string]int64),
	}

	for _, t := range allResult.Tickets {
		switch t.Status {
		case storage.StatusNew:
			summary.OpenTickets++
		case storage.StatusOpen:
			summary.OpenTickets++
		case storage.StatusPending:
			summary.PendingTickets++
		case storage.StatusSolved:
			summary.SolvedTickets++
		case storage.StatusClosed:
			summary.ClosedTickets++
		}
		summary.PerStatus[string(t.Status)]++
		summary.PerPriority[string(t.Priority)]++
	}

	dailyStats, err := s.store.GetDailyStats(today, today)
	if err == nil && len(dailyStats) > 0 {
		ds := dailyStats[0]
		summary.NewToday = int64(ds.NewCount)
		summary.ResolvedToday = int64(ds.ResolvedCount)
		if ds.SlaTotalCount > 0 {
			summary.SlaAchievementRate = float64(ds.SlaAchievedCount) / float64(ds.SlaTotalCount) * 100
		}
	}

	return summary, nil
}

func (s *StatsService) GetDailyStats(startDate, endDate string) ([]*storage.DailyStats, error) {
	if startDate == "" {
		startDate = storage.TicketDateKey(time.Now().AddDate(0, 0, -30))
	}
	if endDate == "" {
		endDate = storage.TicketDateKey(time.Now())
	}

	return s.store.GetDailyStats(startDate, endDate)
}

func (s *StatsService) GetAgentRankings(startDate, endDate string) ([]*storage.AgentStats, error) {
	if startDate == "" {
		startDate = storage.TicketDateKey(time.Now().AddDate(0, 0, -30))
	}
	if endDate == "" {
		endDate = storage.TicketDateKey(time.Now())
	}

	return s.store.GetAgentStats(startDate, endDate)
}
