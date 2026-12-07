package repository

import (
	"context"
	"fmt"
	"math"
	"strings"
	"time"

	"ctstock/backend/internal/models"
	"github.com/jackc/pgx/v5/pgxpool"
)

type ReconciliationRepository struct {
	pool *pgxpool.Pool
}

func NewReconciliationRepository(pool *pgxpool.Pool) *ReconciliationRepository {
	return &ReconciliationRepository{pool: pool}
}

func (r *ReconciliationRepository) Pool() *pgxpool.Pool {
	return r.pool
}

// ReconcileStock atomically records physical count, links stock_adjustment transaction, and updates product stock
func (r *ReconciliationRepository) ReconcileStock(ctx context.Context, userID int, req models.ReconcileRequest) (*models.StockReconciliation, error) {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return nil, fmt.Errorf("failed to begin atomic transaction: %w", err)
	}
	defer tx.Rollback(ctx)

	// 1. Lock Product Row
	var prodName string
	var prodBrand *string
	var stockUnit *string
	var systemStock *float64
	var isCounted bool

	lockSQL := `
		SELECT p.name, b.name, u.name, p.current_stock, p.is_stock_counted
		FROM products p
		LEFT JOIN brands b ON p.brand_id = b.id
		LEFT JOIN units u ON p.unit_id = u.id
		WHERE p.id = $1 AND p.is_active = true
		FOR UPDATE OF p
	`
	err = tx.QueryRow(ctx, lockSQL, req.ProductID).Scan(&prodName, &prodBrand, &stockUnit, &systemStock, &isCounted)
	if err != nil {
		return nil, fmt.Errorf("product with id %d not found or inactive: %w", req.ProductID, err)
	}

	unitSnapshot := "pcs"
	if stockUnit != nil && *stockUnit != "" {
		unitSnapshot = *stockUnit
	}

	// 2. Calculate Difference
	var diff *float64
	var qtyForTx float64

	if systemStock != nil {
		d := req.PhysicalStock - *systemStock
		diff = &d
		qtyForTx = math.Abs(d)
	} else {
		// Previously uncounted (NULL)
		qtyForTx = req.PhysicalStock
	}

	// 3. Create Linked stock_transactions (stock_adjustment) if count changed or initializing
	var txID *int
	if systemStock == nil || *systemStock != req.PhysicalStock {
		var createdTxID int
		noteText := fmt.Sprintf("Stock Opname: %s", req.Reason)
		createTxSQL := `
			INSERT INTO stock_transactions (transaction_type, user_id, notes, transaction_date)
			VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
			RETURNING id
		`
		err = tx.QueryRow(ctx, createTxSQL, models.TransactionTypeStockAdjustment, userID, noteText).Scan(&createdTxID)
		if err != nil {
			return nil, fmt.Errorf("failed to record stock adjustment transaction: %w", err)
		}
		txID = &createdTxID

		// Create transaction item
		insertItemSQL := `
			INSERT INTO stock_transaction_items (transaction_id, product_id, quantity, unit_snapshot)
			VALUES ($1, $2, $3, $4)
		`
		_, err = tx.Exec(ctx, insertItemSQL, createdTxID, req.ProductID, qtyForTx, unitSnapshot)
		if err != nil {
			return nil, fmt.Errorf("failed to record stock adjustment item: %w", err)
		}
	}

	// 4. Update Product Stock
	updateProdSQL := `
		UPDATE products SET
			current_stock = $1,
			is_stock_counted = true,
			updated_at = CURRENT_TIMESTAMP
		WHERE id = $2
	`
	_, err = tx.Exec(ctx, updateProdSQL, req.PhysicalStock, req.ProductID)
	if err != nil {
		return nil, fmt.Errorf("failed to update product stock: %w", err)
	}

	// 5. Create Permanent Audit Record in stock_reconciliations
	var recID int
	var recAt time.Time
	insertRecSQL := `
		INSERT INTO stock_reconciliations (product_id, user_id, system_stock, physical_stock, difference, reason, transaction_id)
		VALUES ($1, $2, $3, $4, $5, $6, $7)
		RETURNING id, reconciled_at
	`
	err = tx.QueryRow(ctx, insertRecSQL, req.ProductID, userID, systemStock, req.PhysicalStock, diff, req.Reason, txID).Scan(&recID, &recAt)
	if err != nil {
		return nil, fmt.Errorf("failed to insert stock reconciliation audit: %w", err)
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, fmt.Errorf("failed to commit reconciliation transaction: %w", err)
	}

	// Fetch user full name for response
	var userFullName string
	_ = r.pool.QueryRow(ctx, "SELECT full_name FROM users WHERE id = $1", userID).Scan(&userFullName)

	return &models.StockReconciliation{
		ID:            recID,
		ProductID:     req.ProductID,
		ProductName:   prodName,
		ProductBrand:  prodBrand,
		StockUnit:     stockUnit,
		UserID:        userID,
		UserFullName:  userFullName,
		SystemStock:   systemStock,
		PhysicalStock: req.PhysicalStock,
		Difference:    diff,
		Reason:        req.Reason,
		TransactionID: txID,
		ReconciledAt:  recAt,
	}, nil
}

// List queries reconciliation audit records with filters
func (r *ReconciliationRepository) List(ctx context.Context, filter models.ReconciliationFilter) ([]models.StockReconciliation, int, error) {
	var conditions []string
	var args []interface{}
	argIdx := 1

	if filter.ProductID != nil {
		conditions = append(conditions, fmt.Sprintf("sr.product_id = $%d", argIdx))
		args = append(args, *filter.ProductID)
		argIdx++
	}

	if filter.UserID != nil {
		conditions = append(conditions, fmt.Sprintf("sr.user_id = $%d", argIdx))
		args = append(args, *filter.UserID)
		argIdx++
	}

	if filter.FromDate != nil {
		conditions = append(conditions, fmt.Sprintf("sr.reconciled_at >= $%d", argIdx))
		args = append(args, *filter.FromDate)
		argIdx++
	}

	if filter.ToDate != nil {
		conditions = append(conditions, fmt.Sprintf("sr.reconciled_at <= $%d", argIdx))
		args = append(args, *filter.ToDate)
		argIdx++
	}

	whereClause := ""
	if len(conditions) > 0 {
		whereClause = "WHERE " + strings.Join(conditions, " AND ")
	}

	// Count
	countSQL := fmt.Sprintf("SELECT COUNT(*) FROM stock_reconciliations sr %s", whereClause)
	var total int
	err := r.pool.QueryRow(ctx, countSQL, args...).Scan(&total)
	if err != nil {
		return nil, 0, fmt.Errorf("failed to count reconciliations: %w", err)
	}

	limit := 50
	if filter.Limit > 0 {
		limit = filter.Limit
	}
	offset := 0
	if filter.Offset > 0 {
		offset = filter.Offset
	}

	query := fmt.Sprintf(`
		SELECT sr.id, sr.product_id, p.name, b.name, u.name,
		       sr.user_id, u2.full_name, sr.system_stock, sr.physical_stock,
		       sr.difference, sr.reason, sr.transaction_id, sr.reconciled_at
		FROM stock_reconciliations sr
		JOIN products p ON sr.product_id = p.id
		LEFT JOIN brands b ON p.brand_id = b.id
		LEFT JOIN units u ON p.unit_id = u.id
		JOIN users u2 ON sr.user_id = u2.id
		%s
		ORDER BY sr.reconciled_at DESC, sr.id DESC
		LIMIT $%d OFFSET $%d
	`, whereClause, argIdx, argIdx+1)

	args = append(args, limit, offset)

	rows, err := r.pool.Query(ctx, query, args...)
	if err != nil {
		return nil, 0, fmt.Errorf("failed to query reconciliations: %w", err)
	}
	defer rows.Close()

	var records []models.StockReconciliation
	for rows.Next() {
		var sr models.StockReconciliation
		err := rows.Scan(
			&sr.ID,
			&sr.ProductID,
			&sr.ProductName,
			&sr.ProductBrand,
			&sr.StockUnit,
			&sr.UserID,
			&sr.UserFullName,
			&sr.SystemStock,
			&sr.PhysicalStock,
			&sr.Difference,
			&sr.Reason,
			&sr.TransactionID,
			&sr.ReconciledAt,
		)
		if err != nil {
			return nil, 0, fmt.Errorf("failed to scan reconciliation: %w", err)
		}
		records = append(records, sr)
	}

	return records, total, nil
}

