package middleware

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"strings"
	"sync"
	"time"

	"github.com/TonyBrTs/fintrack-backend/internal/repository"
	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
)

type cachedUser struct {
	UserID    string
	Email     string
	ExpiresAt time.Time
}

const (
	maxTokenCacheEntries = 2000
	maxTokenCacheTTL     = 60 * time.Second
	apiKeyTouchInterval  = 5 * time.Minute
)

var (
	tokenCache      = make(map[string]cachedUser)
	cacheMutex      sync.RWMutex
	lastUsedTracker = make(map[string]time.Time)
	lastUsedMutex   sync.Mutex
	authHTTPClient  = &http.Client{Timeout: 5 * time.Second}
)

func getSupabaseConfig() (string, string) {
	url := strings.TrimRight(strings.TrimSpace(os.Getenv("SUPABASE_URL")), "/")
	key := strings.TrimSpace(os.Getenv("SUPABASE_ANON_KEY"))
	return url, key
}

func putTokenCache(tokenString string, entry cachedUser) {
	now := time.Now()
	if !entry.ExpiresAt.After(now) {
		return
	}

	cacheMutex.Lock()
	defer cacheMutex.Unlock()

	if len(tokenCache) >= maxTokenCacheEntries {
		for k, v := range tokenCache {
			if now.After(v.ExpiresAt) {
				delete(tokenCache, k)
			}
		}
		// If still full after pruning expired entries, clear to keep memory strictly bounded
		if len(tokenCache) >= maxTokenCacheEntries {
			tokenCache = make(map[string]cachedUser)
		}
	}
	tokenCache[tokenString] = entry
}

func shouldTouchAPIKey(id string, now time.Time) bool {
	lastUsedMutex.Lock()
	defer lastUsedMutex.Unlock()

	if last, ok := lastUsedTracker[id]; ok && now.Sub(last) < apiKeyTouchInterval {
		return false
	}
	if len(lastUsedTracker) > maxTokenCacheEntries {
		for k, t := range lastUsedTracker {
			if now.Sub(t) >= apiKeyTouchInterval {
				delete(lastUsedTracker, k)
			}
		}
	}
	lastUsedTracker[id] = now
	return true
}

// RequireJWTOnly blocks API Key authentication on sensitive routes such as API key management.
func RequireJWTOnly() gin.HandlerFunc {
	return func(c *gin.Context) {
		if c.GetString("authMethod") == "api_key" {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{
				"error": "Esta operación requiere una sesión de usuario activa y no puede ejecutarse con una API Key.",
				"code":  "JWT_REQUIRED",
			})
			return
		}
		c.Next()
	}
}

// AuthMiddleware validates either a persistent API Key or a Supabase JWT.
func AuthMiddleware(apiKeyRepos ...repository.APIKeyRepository) gin.HandlerFunc {
	var apiKeyRepo repository.APIKeyRepository
	if len(apiKeyRepos) > 0 {
		apiKeyRepo = apiKeyRepos[0]
	}

	return func(c *gin.Context) {
		// 1. Check for API Key in X-API-Key header or Authorization header (with fntk_ prefix)
		apiKeyInput := strings.TrimSpace(c.GetHeader("X-API-Key"))
		authHeader := c.GetHeader("Authorization")

		if apiKeyInput == "" && authHeader != "" {
			parts := strings.SplitN(authHeader, " ", 2)
			if len(parts) == 2 && strings.EqualFold(parts[0], "Bearer") {
				tokenStr := strings.TrimSpace(parts[1])
				if strings.HasPrefix(tokenStr, "fntk_") {
					apiKeyInput = tokenStr
				}
			} else if strings.HasPrefix(authHeader, "fntk_") {
				apiKeyInput = strings.TrimSpace(authHeader)
			}
		}

		if apiKeyInput != "" && apiKeyRepo != nil {
			hasher := sha256.New()
			hasher.Write([]byte(apiKeyInput))
			keyHash := hex.EncodeToString(hasher.Sum(nil))

			key, err := apiKeyRepo.FindByHash(c.Request.Context(), keyHash)
			if err != nil || key == nil || !key.IsActive {
				c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
					"error": "Clave API inválida, revocada o inexistente.",
					"code":  "INVALID_API_KEY",
				})
				return
			}

			nowUTC := time.Now().UTC()
			if key.ExpiresAt != nil && nowUTC.After(*key.ExpiresAt) {
				c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
					"error": "La clave API ha expirado.",
					"code":  "EXPIRED_API_KEY",
				})
				return
			}

			// Throttle last_used_at updates with a bounded timeout context
			if shouldTouchAPIKey(key.ID, nowUTC) {
				go func(id string, ts time.Time) {
					ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
					defer cancel()
					_ = apiKeyRepo.UpdateLastUsed(ctx, id, ts)
				}(key.ID, nowUTC)
			}

			c.Set("userID", key.UserID)
			c.Set("authMethod", "api_key")
			c.Next()
			return
		}

		// 2. Fallback to Supabase JWT verification
		if authHeader == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
				"error": "No autorizado. Proporciona un token Bearer o una cabecera X-API-Key válida.",
				"code":  "UNAUTHORIZED",
			})
			return
		}

		parts := strings.SplitN(authHeader, " ", 2)
		if len(parts) != 2 || !strings.EqualFold(parts[0], "Bearer") {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
				"error": "Formato de autenticación no válido. Por favor, inicia sesión de nuevo.",
				"code":  "INVALID_AUTH_FORMAT",
			})
			return
		}

		tokenString := strings.TrimSpace(parts[1])
		if tokenString == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
				"error": "Token de autenticación ausente. Inicia sesión para continuar.",
				"code":  "EMPTY_TOKEN",
			})
			return
		}

		// Check bounded in-memory cache first
		cacheMutex.RLock()
		if cached, ok := tokenCache[tokenString]; ok {
			if time.Now().Before(cached.ExpiresAt) {
				cacheMutex.RUnlock()
				c.Set("userID", cached.UserID)
				c.Set("userEmail", cached.Email)
				c.Set("authMethod", "jwt")
				c.Next()
				return
			}
		}
		cacheMutex.RUnlock()

		supabaseURL, supabaseKey := getSupabaseConfig()
		jwtSecret := strings.TrimSpace(os.Getenv("SUPABASE_JWT_SECRET"))

		if jwtSecret != "" {
			// Fast path: Validate token signature locally with strict HS256 enforcement
			token, err := jwt.Parse(
				tokenString,
				func(t *jwt.Token) (interface{}, error) {
					if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
						return nil, fmt.Errorf("unexpected signing method: %v", t.Header["alg"])
					}
					return []byte(jwtSecret), nil
				},
				jwt.WithValidMethods([]string{"HS256"}),
				jwt.WithExpirationRequired(),
			)

			if err == nil && token.Valid {
				if claims, ok := token.Claims.(jwt.MapClaims); ok {
					sub, _ := claims["sub"].(string)
					aud, _ := claims["aud"].(string)
					iss, _ := claims["iss"].(string)

					validAud := aud == "" || aud == "authenticated"
					validIss := supabaseURL == "" || iss == "" || strings.HasPrefix(iss, supabaseURL)

					if sub != "" && validAud && validIss {
						email, _ := claims["email"].(string)
						cacheExpiry := time.Now().Add(maxTokenCacheTTL)
						if expTime, err := claims.GetExpirationTime(); err == nil && expTime != nil && expTime.Time.Before(cacheExpiry) {
							cacheExpiry = expTime.Time
						}

						putTokenCache(tokenString, cachedUser{
							UserID:    sub,
							Email:     email,
							ExpiresAt: cacheExpiry,
						})

						c.Set("userID", sub)
						c.Set("userEmail", email)
						c.Set("authMethod", "jwt")
						c.Next()
						return
					}
				}
			}
		}

		// Remote verification path with Supabase Auth API
		if supabaseURL == "" || supabaseKey == "" {
			c.AbortWithStatusJSON(http.StatusServiceUnavailable, gin.H{
				"error": "Configuración de autenticación incompleta en el servidor.",
				"code":  "AUTH_MISCONFIGURED",
			})
			return
		}

		req, err := http.NewRequestWithContext(c.Request.Context(), "GET", supabaseURL+"/auth/v1/user", nil)
		if err != nil {
			c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{
				"error": "Failed to create authentication request",
			})
			return
		}

		req.Header.Set("Authorization", "Bearer "+tokenString)
		req.Header.Set("apikey", supabaseKey)

		resp, err := authHTTPClient.Do(req)
		if err != nil {
			c.AbortWithStatusJSON(http.StatusServiceUnavailable, gin.H{
				"error": "El servicio de autenticación no está disponible en este momento. Intenta de nuevo.",
				"code":  "AUTH_UNAVAILABLE",
			})
			return
		}
		defer resp.Body.Close()

		if resp.StatusCode != http.StatusOK {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
				"error": "Tu sesión ha expirado o no es válida. Por favor, inicia sesión nuevamente.",
				"code":  "SESSION_EXPIRED",
			})
			return
		}

		var userInfo struct {
			ID    string `json:"id"`
			Email string `json:"email"`
		}
		if err := json.NewDecoder(resp.Body).Decode(&userInfo); err != nil || userInfo.ID == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
				"error": "No fue posible verificar tus credenciales. Por favor, inicia sesión nuevamente.",
				"code":  "AUTH_VERIFICATION_FAILED",
			})
			return
		}

		putTokenCache(tokenString, cachedUser{
			UserID:    userInfo.ID,
			Email:     userInfo.Email,
			ExpiresAt: time.Now().Add(maxTokenCacheTTL),
		})

		c.Set("userID", userInfo.ID)
		c.Set("userEmail", userInfo.Email)
		c.Set("authMethod", "jwt")
		c.Next()
	}
}
