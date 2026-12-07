package repository

import (
	"context"
	"fmt"
	"time"

	"ctstock/backend/internal/models"
	"github.com/jackc/pgx/v5/pgxpool"
)

type DashboardRepository struct {
	pool *pgxpool.Pool
}

func NewDashboardRepository(pool *pgxpool.Pool) *DashboardRepository {
	return &DashboardRepository{pool: pool}
}

// GetOverview collects dashboard KPIs, low-stock alerts, today's movements, and recent activities
func (r *DashboardRepository) GetOverview(ctx context.Context) (*models.DashboardOverview, error) {
	overview := &models.DashboardOverview{
		GeneratedAt:        time.Now(),
		LowStockAlerts:     []models.LowStockProduct{},
		RecentTransactions: []models.Transaction{},
	}

	// 1. Total products count, counted, and uncounted
	productStatsSQL := `
		SELECT
			COUNT(*) AS total,
			COUNT(*) FILTER (WHERE is_stock_counted = true) AS counted,
			COUNT(*) FILTER (WHERE is_stock_counted = false OR current_stock IS NULL) AS uncounted,
			COUNT(*) FILTER (WHERE is_stock_counted = true AND current_stock <= min_stock_alert) AS low_stock
		FROM products
		WHERE is_active = true
	`
	err := r.pool.QueryRow(ctx, productStatsSQL).Scan(
		&overview.TotalCatalogProducts,
		&overview.CountedProducts,
		&overview.UncountedProducts,
		&overview.LowStockCount,
	)
	if err != nil {
		return nil, fmt.Errorf("failed to query product dashboard metrics: %w", err)
	}

	// 2. Today's movement pulse (since midnight today in local/server time)
	todayStart := time.Now().Truncate(24 * time.Hour)
	todaySQL := `
		SELECT
			COUNT(*) FILTER (WHERE st.transaction_type = 'stock_in') AS in_count,
			COALESCE(SUM(sti.quantity) FILTER (WHERE st.transaction_type = 'stock_in'), 0) AS in_units,
			COUNT(*) FILTER (WHERE st.transaction_type = 'stock_out') AS out_count,
			COALESCE(SUM(sti.quantity) FILTER (WHERE st.transaction_type = 'stock_out'), 0) AS out_units
		FROM stock_transactions st
		LEFT JOIN stock_transaction_items sti ON st.id = sti.transaction_id
		WHERE st.transaction_date >= $1
	`
	err = r.pool.QueryRow(ctx, todaySQL, todayStart).Scan(
		&overview.TodayMovements.StockInCount,
		&overview.TodayMovements.StockInUnits,
		&overview.TodayMovements.StockOutCount,
		&overview.TodayMovements.StockOutUnits,
	)
	if err != nil {
		return nil, fmt.Errorf("failed to query today's movements: %w", err)
	}

	// 3. Top 15 Low Stock Products
	lowStockSQL := `
		SELECT p.id, p.name, b.name, u.name, p.current_stock, p.min_stock_alert
		FROM products p
		LEFT JOIN brands b ON p.brand_id = b.id
		LEFT JOIN units u ON p.unit_id = u.id
		WHERE p.is_active = true AND p.is_stock_counted = true AND p.current_stock <= p.min_stock_alert
		ORDER BY p.current_stock ASC, p.name ASC
		LIMIT 15
	`
	lowRows, err := r.pool.Query(ctx, lowStockSQL)
	if err != nil {
		return nil, fmt.Errorf("failed to query low stock items: %w", err)
	}
	defer lowRows.Close()

	for lowRows.Next() {
		var p models.LowStockProduct
		if err := lowRows.Scan(&p.ID, &p.Name, &p.Brand, &p.StockUnit, &p.CurrentStock, &p.MinStockAlert); err == nil {
			overview.LowStockAlerts = append(overview.LowStockAlerts, p)
		}
	}

	// 4. Recent 10 Transactions with family user tags
	recentTxSQL := `
		SELECT st.id, st.transaction_type, st.user_id, u.full_name, st.notes, st.transaction_date, st.created_at
		FROM stock_transactions st
		JOIN users u ON st.user_id = u.id
		ORDER BY st.transaction_date DESC, st.id DESC
		LIMIT 10
	`
	txRows, err := r.pool.Query(ctx, recentTxSQL)
	if err != nil {
		return nil, fmt.Errorf("failed to query recent transactions: %w", err)
	}
	defer txRows.Close()

	var txIDs []int
	for txRows.Next() {
		var t models.Transaction
		if err := txRows.Scan(
			&t.ID,
			&t.TransactionType,
			&t.UserID,
			&t.UserFullName,
			&t.Notes,
			&t.TransactionDate,
			&t.CreatedAt,
		); err == nil {
			t.Items = []models.TransactionItem{}
			overview.RecentTransactions = append(overview.RecentTransactions, t)
			txIDs = append(txIDs, t.ID)
		}
	}

	// Populate items for recent transactions
	if len(txIDs) > 0 {
		itemsSQL := `
			SELECT sti.id, sti.transaction_id, sti.product_id, p.name, b.name, sti.quantity, sti.unit_snapshot, sti.created_at
			FROM stock_transaction_items sti
			JOIN products p ON sti.product_id = p.id
			LEFT JOIN brands b ON p.brand_id = b.id
			WHERE sti.transaction_id = ANY($1)
			ORDER BY sti.id ASC
		`
		itemRows, err := r.pool.Query(ctx, itemsSQL, txIDs)
		if err == nil {
			defer itemRows.Close()
			itemMap := make(map[int][]models.TransactionItem)
			for itemRows.Next() {
				var item models.TransactionItem
				if err := itemRows.Scan(
					&item.ID,
					&item.TransactionID,
					&item.ProductID,
					&item.ProductName,
					&item.ProductBrand,
					&item.Quantity,
					&item.UnitSnapshot,
					&item.CreatedAt,
				); err == nil {
					itemMap[item.TransactionID] = append(itemMap[item.TransactionID], item)
				}
			}
			for i := range overview.RecentTransactions {
				if items, ok := itemMap[overview.RecentTransactions[i].ID]; ok {
					overview.RecentTransactions[i].Items = items
				}
			}
		}
	}

	return overview, nil
}

