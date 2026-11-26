package services

import (
	"context"

	"ctstock/backend/internal/models"
	"ctstock/backend/internal/repository"
)

type DashboardService struct {
	repo *repository.DashboardRepository
}

func NewDashboardService(repo *repository.DashboardRepository) *DashboardService {
	return &DashboardService{repo: repo}
}

func (s *DashboardService) GetDashboardOverview(ctx context.Context) (*models.DashboardOverview, error) {
	return s.repo.GetOverview(ctx)
}

