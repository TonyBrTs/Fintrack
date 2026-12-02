package middleware

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

// RequireAPIKeysPermission verifies in public.user_permissions that the authenticated
// user has can_access_api_keys = true before allowing access to /api/api-keys endpoints.
func RequireAPIKeysPermission(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		userID := c.GetString("userID")
		if userID == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
				"error": "Sesión no autenticada.",
				"code":  "UNAUTHORIZED",
			})
			return
		}

		// Local memory-only dev fallback when no PostgreSQL DB is attached
		if db == nil {
			c.Next()
			return
		}

		var allowed bool
		err := db.WithContext(c.Request.Context()).
			Raw("SELECT can_access_api_keys FROM public.user_permissions WHERE user_id = ? LIMIT 1", userID).
			Scan(&allowed).Error
		if err != nil || !allowed {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{
				"error": "No tienes permiso para administrar claves API.",
				"code":  "API_KEYS_PERMISSION_REQUIRED",
			})
			return
		}

		c.Next()
	}
}
