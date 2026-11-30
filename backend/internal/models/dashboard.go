package models

import "time"

// LowStockProduct represents a product with stock below or equal to its threshold
type LowStockProduct struct {
	ID            int      `json:"id"`
	Name          string   `json:"name"`
	Brand         *string  `json:"brand"`
	StockUnit     *string  `json:"stock_unit"`
	CurrentStock  *float64 `json:"current_stock"`
	MinStockAlert float64  `json:"min_stock_alert"`
}

// TodayMovementSummary represents today's inventory activity pulse
type TodayMovementSummary struct {
	StockInCount   int     `json:"stock_in_count"`
	StockInUnits   float64 `json:"stock_in_units"`
	StockOutCount  int     `json:"stock_out_count"`
	StockOutUnits  float64 `json:"stock_out_units"`
}

// DashboardOverview represents the complete dashboard payload for store managers
type DashboardOverview struct {
	TotalCatalogProducts int                  `json:"total_catalog_products"`
	CountedProducts      int                  `json:"counted_products"`
	UncountedProducts    int                  `json:"uncounted_products"`
	LowStockCount        int                  `json:"low_stock_count"`
	TodayMovements       TodayMovementSummary `json:"today_movements"`
	LowStockAlerts       []LowStockProduct    `json:"low_stock_alerts"`
	RecentTransactions   []Transaction        `json:"recent_transactions"`
	GeneratedAt          time.Time            `json:"generated_at"`
}

