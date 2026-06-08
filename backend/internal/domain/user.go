package domain

import (
	"ticketing/internal/storage"
)

type UserService struct {
	store storage.Store
}

func NewUserService(store storage.Store) *UserService {
	return &UserService{
		store: store,
	}
}

func (s *UserService) GetUser(id int64) (*storage.User, error) {
	return s.store.GetUser(id)
}

func (s *UserService) ListUsers(role storage.UserRole) ([]*storage.User, error) {
	return s.store.ListUsers(role)
}

func (s *UserService) Login(userID int64) (*storage.User, error) {
	user, err := s.store.GetUser(userID)
	if err != nil {
		return nil, err
	}

	s.store.UpdateUserStatus(userID, storage.StatusOnline)
	user.Status = storage.StatusOnline

	return user, nil
}

func (s *UserService) UpdateStatus(id int64, status storage.UserStatus) error {
	return s.store.UpdateUserStatus(id, status)
}

func (s *UserService) ListOnlineAgents() ([]*storage.User, error) {
	return s.store.ListOnlineAgents()
}
