package models

import "time"

// StockReconciliation represents an audit record of a physical stock count (Stock Opname)
type StockReconciliation struct {
	ID            int       `json:"id"`
	ProductID     int       `json:"product_id"`
	ProductName   string    `json:"product_name,omitempty"`
	ProductBrand  *string   `json:"product_brand,omitempty"`
	StockUnit     *string   `json:"stock_unit,omitempty"`
	UserID        int       `json:"user_id"`
	UserFullName  string    `json:"user_full_name,omitempty"`
	SystemStock   *float64  `json:"system_stock"`
	PhysicalStock float64   `json:"physical_stock"`
	Difference    *float64  `json:"difference"`
	Reason        string    `json:"reason"`
	TransactionID *int      `json:"transaction_id"`
	ReconciledAt  time.Time `json:"reconciled_at"`
}

// ReconcileRequest represents the payload submitted by store staff for a physical count
type ReconcileRequest struct {
	ProductID     int     `json:"product_id"`
	PhysicalStock float64 `json:"physical_stock"`
	Reason        string  `json:"reason"`
}

// ReconciliationFilter defines query filters for reconciliation audit logs
type ReconciliationFilter struct {
	ProductID *int
	UserID    *int
	FromDate  *time.Time
	ToDate    *time.Time
	Limit     int
	Offset    int
}

// ReconciliationListResponse wraps paginated reconciliation audit records
type ReconciliationListResponse struct {
	Data       []StockReconciliation `json:"data"`
	TotalCount int                   `json:"total_count"`
	Limit      int                   `json:"limit"`
	Offset     int                   `json:"offset"`
}

