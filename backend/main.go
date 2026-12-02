package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"time"

	"github.com/TonyBrTs/fintrack-backend/internal/database"
	"github.com/TonyBrTs/fintrack-backend/internal/handlers"
	"github.com/TonyBrTs/fintrack-backend/internal/middleware"
	"github.com/TonyBrTs/fintrack-backend/internal/repository"
	"github.com/TonyBrTs/fintrack-backend/internal/repository/gorm_repo"
	"github.com/TonyBrTs/fintrack-backend/internal/repository/memory_repo"
	"github.com/TonyBrTs/fintrack-backend/internal/services"
	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
)

const (
	expensesFile          = "expenses.json"
	incomesFile           = "incomes.json"
	goalsFile             = "goals.json"
	categoriesFile        = "categories.json"
	recurringExpensesFile = "recurring_expenses.json"
	recurringIncomesFile  = "recurring_incomes.json"
	apiKeysFile           = "api_keys.json"
)

func main() {
	// 1. Load environment configuration
	if err := godotenv.Load(); err != nil {
		log.Println("[Env] No .env file found or error loading, checking system environment variables.")
	}

	// 2. Initialize Database Connection
	db, err := database.InitDB()
	if err != nil {
		if os.Getenv("DATABASE_URL") != "" || os.Getenv("APP_ENV") == "production" {
			log.Fatalf("[Fatal] Database initialization failed with DATABASE_URL configured: %v", err)
		}
		log.Printf("Warning: Database initialization failed: %v. Using local storage.\n", err)
	}

	// 3. Instantiate Repositories (Liskov Substitution Principle: GORM or Memory fallback)
	var (
		expenseRepo         repository.ExpenseRepository
		incomeRepo          repository.IncomeRepository
		goalRepo            repository.GoalRepository
		categoryRepo        repository.CategoryRepository
		recurringRepo       repository.RecurringExpenseRepository
		recurringIncomeRepo repository.RecurringIncomeRepository
		apiKeyRepo          repository.APIKeyRepository
	)

	if db != nil {
		log.Println("[Storage] Initializing GORM PostgreSQL repositories...")
		expenseRepo = gorm_repo.NewGormExpenseRepository(db)
		incomeRepo = gorm_repo.NewGormIncomeRepository(db)
		goalRepo = gorm_repo.NewGormGoalRepository(db)
		categoryRepo = gorm_repo.NewGormCategoryRepository(db)
		recurringRepo = gorm_repo.NewGormRecurringExpenseRepository(db)
		recurringIncomeRepo = gorm_repo.NewGormRecurringIncomeRepository(db)
		apiKeyRepo = gorm_repo.NewGormAPIKeyRepository(db)
	} else {
		log.Println("[Storage] Initializing Memory & JSON fallback repositories...")
		expenseRepo = memory_repo.NewMemoryExpenseRepository(expensesFile)
		incomeRepo = memory_repo.NewMemoryIncomeRepository(incomesFile)
		goalRepo = memory_repo.NewMemoryGoalRepository(goalsFile)
		categoryRepo = memory_repo.NewMemoryCategoryRepository(categoriesFile)
		recurringRepo = memory_repo.NewMemoryRecurringExpenseRepository(recurringExpensesFile)
		recurringIncomeRepo = memory_repo.NewMemoryRecurringIncomeRepository(recurringIncomesFile)
		apiKeyRepo = memory_repo.NewMemoryAPIKeyRepository(apiKeysFile)
	}

	// 4. Instantiate Services (Dependency Inversion: Injecting Repositories)
	expenseService := services.NewExpenseService(expenseRepo, categoryRepo)
	incomeService := services.NewIncomeService(incomeRepo, categoryRepo)
	goalService := services.NewGoalService(goalRepo)
	categoryService := services.NewCategoryService(categoryRepo, expenseRepo, incomeRepo)
	recurringService := services.NewRecurringExpenseService(recurringRepo, expenseRepo)
	recurringIncomeService := services.NewRecurringIncomeService(recurringIncomeRepo, incomeRepo)
	apiKeyService := services.NewAPIKeyService(apiKeyRepo)

	// 5. Instantiate Handlers (Single Responsibility: Pure HTTP mapping)
	expenseHandler := handlers.NewExpenseHandler(expenseService)
	incomeHandler := handlers.NewIncomeHandler(incomeService)
	goalHandler := handlers.NewGoalHandler(goalService)
	categoryHandler := handlers.NewCategoryHandler(categoryService)
	recurringHandler := handlers.NewRecurringExpenseHandler(recurringService)
	recurringIncomeHandler := handlers.NewRecurringIncomeHandler(recurringIncomeService)
	apiKeyHandler := handlers.NewAPIKeyHandler(apiKeyService)
	paymentMethodHandler := handlers.NewPaymentMethodHandler()

	// 6. Background scheduler for due recurring transactions (Single Responsibility Principle)
	scheduler := services.NewRecurringScheduler(recurringService, recurringIncomeService, 1*time.Hour)
	scheduler.Start(context.Background())

	// 7. Setup Gin Router & Middlewares
	router := gin.Default()
	router.Use(middleware.SecurityHeadersMiddleware())
	router.Use(middleware.RateLimitMiddleware(120, time.Minute))
	router.Use(middleware.CORSMiddleware())

	// Public Health & Operational Endpoints
	router.GET("/health", handlers.HealthCheck)
	router.GET("/version", handlers.VersionCheck)
	router.GET("/commit", handlers.VersionCheck)
	router.GET("/payment-methods", paymentMethodHandler.GetPaymentMethods)

	// Protected API Routes (Supabase Auth Middleware & API Key Auth)
	api := router.Group("/api")
	api.Use(middleware.AuthMiddleware(apiKeyRepo))
	{
		// Payment Methods API
		api.GET("/payment-methods", paymentMethodHandler.GetPaymentMethods)

		// Expenses API
		api.GET("/expenses", expenseHandler.GetExpenses)
		api.POST("/expenses", expenseHandler.CreateExpense)
		api.PUT("/expenses/:id", expenseHandler.UpdateExpense)
		api.DELETE("/expenses/:id", expenseHandler.DeleteExpense)

		// Recurring / Fixed Expenses API
		api.GET("/recurring-expenses", recurringHandler.GetRecurringExpenses)
		api.POST("/recurring-expenses", recurringHandler.CreateRecurringExpense)
		api.PUT("/recurring-expenses/:id", recurringHandler.UpdateRecurringExpense)
		api.DELETE("/recurring-expenses/:id", recurringHandler.DeleteRecurringExpense)
		api.POST("/recurring-expenses/sync", recurringHandler.SyncDueExpenses)
		api.POST("/recurring-expenses/:id/execute-now", recurringHandler.ExecuteNow)

		// Incomes API
		api.GET("/incomes", incomeHandler.GetIncomes)
		api.POST("/incomes", incomeHandler.CreateIncome)
		api.PUT("/incomes/:id", incomeHandler.UpdateIncome)
		api.DELETE("/incomes/:id", incomeHandler.DeleteIncome)

		// Recurring / Fixed Incomes API
		api.GET("/recurring-incomes", recurringIncomeHandler.GetRecurringIncomes)
		api.POST("/recurring-incomes", recurringIncomeHandler.CreateRecurringIncome)
		api.PUT("/recurring-incomes/:id", recurringIncomeHandler.UpdateRecurringIncome)
		api.DELETE("/recurring-incomes/:id", recurringIncomeHandler.DeleteRecurringIncome)
		api.POST("/recurring-incomes/sync", recurringIncomeHandler.SyncDueIncomes)
		api.POST("/recurring-incomes/:id/execute-now", recurringIncomeHandler.ExecuteNow)

		// Goals API
		api.GET("/goals", goalHandler.GetGoals)
		api.POST("/goals", goalHandler.CreateGoal)
		api.PUT("/goals/:id", goalHandler.UpdateGoal)
		api.DELETE("/goals/:id", goalHandler.DeleteGoal)

		// Categories API
		api.GET("/categories", categoryHandler.GetCategories)
		api.POST("/categories", categoryHandler.CreateCategory)
		api.DELETE("/categories/:id", categoryHandler.DeleteCategory)

		// API Keys API (requires active user JWT session + DB user_permissions.can_access_api_keys)
		apiKeys := api.Group("/api-keys", middleware.RequireJWTOnly(), middleware.RequireAPIKeysPermission(db))
		{
			apiKeys.GET("", apiKeyHandler.GetKeys)
			apiKeys.POST("", apiKeyHandler.CreateKey)
			apiKeys.DELETE("/:id", apiKeyHandler.DeleteKey)
		}
	}

	// 8. Start HTTP Server with explicit timeouts
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	srv := &http.Server{
		Addr:              ":" + port,
		Handler:           router,
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       20 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	log.Printf("FinTrack API server starting on port %s...\n", port)
	if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		log.Fatalf("Server failed to run: %v", err)
	}
}

