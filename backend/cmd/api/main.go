package main

import (
	"context"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	"ctstock/backend/internal/config"
	"ctstock/backend/internal/database"
	"ctstock/backend/internal/handlers"
	"ctstock/backend/internal/middleware"
	"ctstock/backend/internal/repository"
	"ctstock/backend/internal/services"
)

type HealthResponse struct {
	Status    string    `json:"status"`
	Timestamp time.Time `json:"timestamp"`
	Service   string    `json:"service"`
}

type DBHealthResponse struct {
	Status    string    `json:"status"`
	Database  string    `json:"database"`
	Timestamp time.Time `json:"timestamp"`
	Error     string    `json:"error,omitempty"`
}

func main() {
	// 1. Load Environment Configuration
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("Failed to load configuration: %v", err)
	}

	log.Printf("Starting CTStock Backend on port :%s (env: %s)\n", cfg.Port, cfg.Env)

	// 2. Connect to PostgreSQL
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()

	var authHandler *handlers.AuthHandler
	var productHandler *handlers.ProductHandler
	var stockHandler *handlers.StockHandler
	var dashboardHandler *handlers.DashboardHandler
	var recHandler *handlers.ReconciliationHandler
	var authMiddleware func(http.Handler) http.Handler

	db, err := database.Connect(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Printf("Warning: Failed to connect to database at startup: %v\n", err)
		log.Println("Server will still start to provide health status. Ensure PostgreSQL is running.")
	} else {
		defer db.Close()

		// Run pending migrations
		migrator := database.NewMigrationRunner(db.Pool, "migrations")
		if err := migrator.Up(ctx); err != nil {
			log.Printf("Migration warning: %v\n", err)
		}

		// Repositories
		userRepo := repository.NewUserRepository(db.Pool)
		productRepo := repository.NewProductRepository(db.Pool)
		txRepo := repository.NewTransactionRepository(db.Pool)
		dashRepo := repository.NewDashboardRepository(db.Pool)
		recRepo := repository.NewReconciliationRepository(db.Pool)

		// Services
		authService := services.NewAuthService(userRepo, cfg.JWTSecret)
		productService := services.NewProductService(productRepo)
		stockService := services.NewStockService(txRepo)
		dashService := services.NewDashboardService(dashRepo)
		recService := services.NewReconciliationService(recRepo, productRepo)

		// Handlers
		authHandler = handlers.NewAuthHandler(authService)
		productHandler = handlers.NewProductHandler(productService)
		stockHandler = handlers.NewStockHandler(stockService)
		dashboardHandler = handlers.NewDashboardHandler(dashService)
		recHandler = handlers.NewReconciliationHandler(recService)
		authMiddleware = middleware.AuthMiddleware(authService)
	}

	// 3. Set Up HTTP Routes
	mux := http.NewServeMux()

	// GET /health - Basic server liveness check
	mux.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet {
			http.Error(w, "Method Not Allowed", http.StatusMethodNotAllowed)
			return
		}

		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)
		_ = json.NewEncoder(w).Encode(HealthResponse{
			Status:    "ok",
			Timestamp: time.Now(),
			Service:   "ctstock-backend",
		})
	})

	// GET /health/db - Database connectivity check
	mux.HandleFunc("/health/db", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet {
			http.Error(w, "Method Not Allowed", http.StatusMethodNotAllowed)
			return
		}

		w.Header().Set("Content-Type", "application/json")

		if db == nil {
			w.WriteHeader(http.StatusServiceUnavailable)
			_ = json.NewEncoder(w).Encode(DBHealthResponse{
				Status:    "unhealthy",
				Database:  "disconnected",
				Timestamp: time.Now(),
				Error:     "database connection not initialized",
			})
			return
		}

		pingCtx, pingCancel := context.WithTimeout(r.Context(), 2*time.Second)
		defer pingCancel()

		if err := db.Ping(pingCtx); err != nil {
			w.WriteHeader(http.StatusServiceUnavailable)
			_ = json.NewEncoder(w).Encode(DBHealthResponse{
				Status:    "unhealthy",
				Database:  "disconnected",
				Timestamp: time.Now(),
				Error:     err.Error(),
			})
			return
		}

		w.WriteHeader(http.StatusOK)
		_ = json.NewEncoder(w).Encode(DBHealthResponse{
			Status:    "ok",
			Database:  "connected",
			Timestamp: time.Now(),
		})
	})

	// Auth Endpoints
	mux.HandleFunc("/api/auth/login", func(w http.ResponseWriter, r *http.Request) {
		if authHandler == nil {
			http.Error(w, `{"error":"Database not available"}`, http.StatusServiceUnavailable)
			return
		}
		authHandler.Login(w, r)
	})

	mux.HandleFunc("/api/auth/me", func(w http.ResponseWriter, r *http.Request) {
		if authHandler == nil || authMiddleware == nil {
			http.Error(w, `{"error":"Database not available"}`, http.StatusServiceUnavailable)
			return
		}
		authMiddleware(http.HandlerFunc(authHandler.Me)).ServeHTTP(w, r)
	})

	// Product Endpoints (Protected by JWT)
	mux.HandleFunc("/api/products", func(w http.ResponseWriter, r *http.Request) {
		if productHandler == nil || authMiddleware == nil {
			http.Error(w, `{"error":"Database not available"}`, http.StatusServiceUnavailable)
			return
		}
		authMiddleware(http.HandlerFunc(productHandler.HandleProducts)).ServeHTTP(w, r)
	})

	mux.HandleFunc("/api/products/", func(w http.ResponseWriter, r *http.Request) {
		if productHandler == nil || authMiddleware == nil {
			http.Error(w, `{"error":"Database not available"}`, http.StatusServiceUnavailable)
			return
		}
		if strings.Trim(r.URL.Path, "/") == "api/products" {
			authMiddleware(http.HandlerFunc(productHandler.HandleProducts)).ServeHTTP(w, r)
			return
		}
		authMiddleware(http.HandlerFunc(productHandler.HandleProductByID)).ServeHTTP(w, r)
	})

	// Stock In & Stock Out Endpoints (Protected by JWT)
	mux.HandleFunc("/api/stock/in", func(w http.ResponseWriter, r *http.Request) {
		if stockHandler == nil || authMiddleware == nil {
			http.Error(w, `{"error":"Database not available"}`, http.StatusServiceUnavailable)
			return
		}
		authMiddleware(http.HandlerFunc(stockHandler.StockIn)).ServeHTTP(w, r)
	})

	mux.HandleFunc("/api/stock/out", func(w http.ResponseWriter, r *http.Request) {
		if stockHandler == nil || authMiddleware == nil {
			http.Error(w, `{"error":"Database not available"}`, http.StatusServiceUnavailable)
			return
		}
		authMiddleware(http.HandlerFunc(stockHandler.StockOut)).ServeHTTP(w, r)
	})

	// Stock Reconciliation Endpoints (Protected by JWT)
	mux.HandleFunc("/api/stock/reconcile", func(w http.ResponseWriter, r *http.Request) {
		if recHandler == nil || authMiddleware == nil {
			http.Error(w, `{"error":"Database not available"}`, http.StatusServiceUnavailable)
			return
		}
		authMiddleware(http.HandlerFunc(recHandler.Reconcile)).ServeHTTP(w, r)
	})

	mux.HandleFunc("/api/stock/reconciliations", func(w http.ResponseWriter, r *http.Request) {
		if recHandler == nil || authMiddleware == nil {
			http.Error(w, `{"error":"Database not available"}`, http.StatusServiceUnavailable)
			return
		}
		authMiddleware(http.HandlerFunc(recHandler.ListReconciliations)).ServeHTTP(w, r)
	})

	// Transaction History Endpoints (Protected by JWT)
	mux.HandleFunc("/api/transactions", func(w http.ResponseWriter, r *http.Request) {
		if stockHandler == nil || authMiddleware == nil {
			http.Error(w, `{"error":"Database not available"}`, http.StatusServiceUnavailable)
			return
		}
		authMiddleware(http.HandlerFunc(stockHandler.ListTransactions)).ServeHTTP(w, r)
	})

	mux.HandleFunc("/api/transactions/", func(w http.ResponseWriter, r *http.Request) {
		if stockHandler == nil || authMiddleware == nil {
			http.Error(w, `{"error":"Database not available"}`, http.StatusServiceUnavailable)
			return
		}
		if strings.Trim(r.URL.Path, "/") == "api/transactions" {
			authMiddleware(http.HandlerFunc(stockHandler.ListTransactions)).ServeHTTP(w, r)
			return
		}
		authMiddleware(http.HandlerFunc(stockHandler.GetTransactionByID)).ServeHTTP(w, r)
	})

	// Dashboard Overview Endpoint (Protected by JWT)
	mux.HandleFunc("/api/dashboard", func(w http.ResponseWriter, r *http.Request) {
		if dashboardHandler == nil || authMiddleware == nil {
			http.Error(w, `{"error":"Database not available"}`, http.StatusServiceUnavailable)
			return
		}
		authMiddleware(http.HandlerFunc(dashboardHandler.GetOverview)).ServeHTTP(w, r)
	})

	// Excel Stock Report Download (Protected by JWT)
	mux.HandleFunc("/api/reports/export", func(w http.ResponseWriter, r *http.Request) {
		if recHandler == nil || authMiddleware == nil {
			http.Error(w, `{"error":"Database not available"}`, http.StatusServiceUnavailable)
			return
		}
		authMiddleware(http.HandlerFunc(recHandler.ExportStockExcel)).ServeHTTP(w, r)
	})

	// 4. Configure HTTP Server with CORS
	server := &http.Server{
		Addr:         ":" + cfg.Port,
		Handler:      middleware.CORSMiddleware(mux),
		ReadTimeout:  30 * time.Second,
		WriteTimeout: 30 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	// 5. Start Server in a separate Goroutine
	serverErrors := make(chan error, 1)
	go func() {
		log.Printf("Server listening on http://localhost:%s\n", cfg.Port)
		serverErrors <- server.ListenAndServe()
	}()

	// 6. Graceful Shutdown Setup
	shutdown := make(chan os.Signal, 1)
	signal.Notify(shutdown, os.Interrupt, syscall.SIGTERM)

	select {
	case err := <-serverErrors:
		if !errors.Is(err, http.ErrServerClosed) {
			log.Fatalf("Server error: %v", err)
		}
	case sig := <-shutdown:
		log.Printf("Received signal %v: initiating graceful shutdown\n", sig)

		shutdownCtx, shutdownCancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer shutdownCancel()

		if err := server.Shutdown(shutdownCtx); err != nil {
			log.Printf("Forced shutdown error: %v\n", err)
			_ = server.Close()
		}

		log.Println("Server gracefully stopped")
	}
}
