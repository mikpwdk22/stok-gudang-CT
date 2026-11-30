package services

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"strings"

	"ctstock/backend/internal/models"
	"ctstock/backend/internal/repository"
	"github.com/xuri/excelize/v2"
)

type ReconciliationService struct {
	recRepo  *repository.ReconciliationRepository
	prodRepo *repository.ProductRepository
}

func NewReconciliationService(recRepo *repository.ReconciliationRepository, prodRepo *repository.ProductRepository) *ReconciliationService {
	return &ReconciliationService{
		recRepo:  recRepo,
		prodRepo: prodRepo,
	}
}

// Reconcile executes a physical stock opname audit
func (s *ReconciliationService) Reconcile(ctx context.Context, userID int, req models.ReconcileRequest) (*models.StockReconciliation, error) {
	if req.ProductID <= 0 {
		return nil, errors.New("invalid product_id")
	}
	if req.PhysicalStock < 0 {
		return nil, errors.New("physical_stock cannot be negative")
	}
	req.Reason = strings.TrimSpace(req.Reason)
	if req.Reason == "" {
		return nil, errors.New("alasan (reason) wajib diisi untuk Stock Opname / Rekonsiliasi")
	}

	return s.recRepo.ReconcileStock(ctx, userID, req)
}

// ListReconciliations retrieves audit logs matching filters
func (s *ReconciliationService) ListReconciliations(ctx context.Context, filter models.ReconciliationFilter) (*models.ReconciliationListResponse, error) {
	records, total, err := s.recRepo.List(ctx, filter)
	if err != nil {
		return nil, err
	}
	if records == nil {
		records = []models.StockReconciliation{}
	}

	limit := filter.Limit
	if limit <= 0 {
		limit = 50
	}

	return &models.ReconciliationListResponse{
		Data:       records,
		TotalCount: total,
		Limit:      limit,
		Offset:     filter.Offset,
	}, nil
}

// ExportCatalogAndStockToExcel generates a formatted Excel workbook of catalog & stock
func (s *ReconciliationService) ExportCatalogAndStockToExcel(ctx context.Context) ([]byte, error) {
	// Query all active products
	filter := models.ProductFilter{Limit: 100000}
	products, _, err := s.prodRepo.List(ctx, filter)
	if err != nil {
		return nil, fmt.Errorf("failed to fetch products for export: %w", err)
	}

	f := excelize.NewFile()
	sheetName := "Stok & Harga"
	f.SetSheetName("Sheet1", sheetName)

	// Set Header Columns
	headers := []string{
		"No",
		"Nama Barang",
		"Merk",
		"Satuan",
		"Harga Jual 1 (Normal)",
		"Harga Jual 2 (Nego)",
		"Cash",
		"Basis Harga",
		"Stok Saat Ini",
		"Status Stok",
	}

	headerStyle, _ := f.NewStyle(&excelize.Style{
		Font:      &excelize.Font{Bold: true, Color: "#FFFFFF"},
		Fill:      excelize.Fill{Type: "pattern", Color: []string{"#1E40AF"}, Pattern: 1},
		Alignment: &excelize.Alignment{Horizontal: "center", Vertical: "center"},
	})

	for colIdx, header := range headers {
		cell, _ := excelize.CoordinatesToCellName(colIdx+1, 1)
		f.SetCellValue(sheetName, cell, header)
		f.SetCellStyle(sheetName, cell, cell, headerStyle)
	}

	// Fill Rows
	for rowIdx, p := range products {
		rowNum := rowIdx + 2

		brand := "-"
		if p.Brand != nil && *p.Brand != "" {
			brand = *p.Brand
		}

		unit := "-"
		if p.StockUnit != nil && *p.StockUnit != "" {
			unit = *p.StockUnit
		}

		p1 := "-"
		if p.Price1 != nil {
			p1 = fmt.Sprintf("%.2f", *p.Price1)
		}
		p2 := "-"
		if p.Price2 != nil {
			p2 = fmt.Sprintf("%.2f", *p.Price2)
		}
		pcash := "-"
		if p.PriceCash != nil {
			pcash = fmt.Sprintf("%.2f", *p.PriceCash)
		}

		basis := "-"
		if p.PricingBasis != nil && *p.PricingBasis != "" {
			basis = *p.PricingBasis
		}

		stockStr := "Belum dihitung"
		statusStr := "Belum dihitung"
		if p.IsStockCounted && p.CurrentStock != nil {
			stockStr = fmt.Sprintf("%.2f", *p.CurrentStock)
			if *p.CurrentStock == 0 {
				statusStr = "Habis"
			} else if *p.CurrentStock <= p.MinStockAlert {
				statusStr = "Menipis (Low Stock)"
			} else {
				statusStr = "Tersedia"
			}
		}

		f.SetCellValue(sheetName, fmt.Sprintf("A%d", rowNum), rowIdx+1)
		f.SetCellValue(sheetName, fmt.Sprintf("B%d", rowNum), p.Name)
		f.SetCellValue(sheetName, fmt.Sprintf("C%d", rowNum), brand)
		f.SetCellValue(sheetName, fmt.Sprintf("D%d", rowNum), unit)
		f.SetCellValue(sheetName, fmt.Sprintf("E%d", rowNum), p1)
		f.SetCellValue(sheetName, fmt.Sprintf("F%d", rowNum), p2)
		f.SetCellValue(sheetName, fmt.Sprintf("G%d", rowNum), pcash)
		f.SetCellValue(sheetName, fmt.Sprintf("H%d", rowNum), basis)
		f.SetCellValue(sheetName, fmt.Sprintf("I%d", rowNum), stockStr)
		f.SetCellValue(sheetName, fmt.Sprintf("J%d", rowNum), statusStr)
	}

	// Auto column widths
	f.SetColWidth(sheetName, "A", "A", 6)
	f.SetColWidth(sheetName, "B", "B", 40)
	f.SetColWidth(sheetName, "C", "C", 16)
	f.SetColWidth(sheetName, "D", "D", 12)
	f.SetColWidth(sheetName, "E", "G", 18)
	f.SetColWidth(sheetName, "H", "H", 14)
	f.SetColWidth(sheetName, "I", "J", 18)

	var buf bytes.Buffer
	if err := f.Write(&buf); err != nil {
		return nil, fmt.Errorf("failed to encode excel file: %w", err)
	}

	return buf.Bytes(), nil
}

