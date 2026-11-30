package handlers

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"time"

	"ctstock/backend/internal/middleware"
	"ctstock/backend/internal/models"
	"ctstock/backend/internal/services"
)

type ReconciliationHandler struct {
	recService *services.ReconciliationService
}

func NewReconciliationHandler(recService *services.ReconciliationService) *ReconciliationHandler {
	return &ReconciliationHandler{recService: recService}
}

// Reconcile handles POST /api/stock/reconcile
func (h *ReconciliationHandler) Reconcile(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	if r.Method != http.MethodPost {
		w.WriteHeader(http.StatusMethodNotAllowed)
		_ = json.NewEncoder(w).Encode(map[string]string{"error": "Method Not Allowed"})
		return
	}

	claims, ok := r.Context().Value(middleware.UserContextKey).(*services.JWTClaims)
	if !ok || claims == nil {
		w.WriteHeader(http.StatusUnauthorized)
		_ = json.NewEncoder(w).Encode(map[string]string{"error": "Unauthorized"})
		return
	}

	var req models.ReconcileRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		w.WriteHeader(http.StatusBadRequest)
		_ = json.NewEncoder(w).Encode(map[string]string{"error": "Invalid JSON request body"})
		return
	}

	record, err := h.recService.Reconcile(r.Context(), claims.UserID, req)
	if err != nil {
		w.WriteHeader(http.StatusBadRequest)
		_ = json.NewEncoder(w).Encode(map[string]string{"error": err.Error()})
		return
	}

	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(record)
}

// ListReconciliations handles GET /api/stock/reconciliations
func (h *ReconciliationHandler) ListReconciliations(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	if r.Method != http.MethodGet {
		w.WriteHeader(http.StatusMethodNotAllowed)
		_ = json.NewEncoder(w).Encode(map[string]string{"error": "Method Not Allowed"})
		return
	}

	query := r.URL.Query()
	filter := models.ReconciliationFilter{}

	if prodStr := query.Get("product_id"); prodStr != "" {
		if pid, err := strconv.Atoi(prodStr); err == nil && pid > 0 {
			filter.ProductID = &pid
		}
	}

	if userStr := query.Get("user_id"); userStr != "" {
		if uid, err := strconv.Atoi(userStr); err == nil && uid > 0 {
			filter.UserID = &uid
		}
	}

	if fromStr := query.Get("from"); fromStr != "" {
		if t, err := time.Parse("2006-01-02", fromStr); err == nil {
			filter.FromDate = &t
		}
	}

	if toStr := query.Get("to"); toStr != "" {
		if t, err := time.Parse("2006-01-02", toStr); err == nil {
			t = t.Add(24*time.Hour - time.Nanosecond)
			filter.ToDate = &t
		}
	}

	if limitStr := query.Get("limit"); limitStr != "" {
		if l, err := strconv.Atoi(limitStr); err == nil && l > 0 {
			filter.Limit = l
		}
	}

	if offsetStr := query.Get("offset"); offsetStr != "" {
		if o, err := strconv.Atoi(offsetStr); err == nil && o >= 0 {
			filter.Offset = o
		}
	}

	resp, err := h.recService.ListReconciliations(r.Context(), filter)
	if err != nil {
		w.WriteHeader(http.StatusInternalServerError)
		_ = json.NewEncoder(w).Encode(map[string]string{"error": err.Error()})
		return
	}

	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(resp)
}

// ExportStockExcel handles GET /api/reports/export
func (h *ReconciliationHandler) ExportStockExcel(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "Method Not Allowed", http.StatusMethodNotAllowed)
		return
	}

	fileBytes, err := h.recService.ExportCatalogAndStockToExcel(r.Context())
	if err != nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusInternalServerError)
		_ = json.NewEncoder(w).Encode(map[string]string{"error": err.Error()})
		return
	}

	fileName := fmt.Sprintf("CTStock_Laporan_Stok_%s.xlsx", time.Now().Format("20060102_150405"))
	w.Header().Set("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
	w.Header().Set("Content-Disposition", fmt.Sprintf("attachment; filename=\"%s\"", fileName))
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write(fileBytes)
}

