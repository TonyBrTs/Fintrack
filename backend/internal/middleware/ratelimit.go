package middleware

import (
	"net/http"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
)

type rateBucket struct {
	count   int
	resetAt time.Time
}

// RateLimitMiddleware enforces a fixed-window request cap per client IP with bounded memory.
func RateLimitMiddleware(maxRequests int, window time.Duration) gin.HandlerFunc {
	var (
		mu      sync.Mutex
		buckets = make(map[string]*rateBucket)
	)

	return func(c *gin.Context) {
		ip := c.ClientIP()
		now := time.Now()

		mu.Lock()
		if len(buckets) > 5000 {
			for k, b := range buckets {
				if now.After(b.resetAt) {
					delete(buckets, k)
				}
			}
		}

		b, exists := buckets[ip]
		if !exists || now.After(b.resetAt) {
			b = &rateBucket{
				count:   1,
				resetAt: now.Add(window),
			}
			buckets[ip] = b
			mu.Unlock()
			c.Next()
			return
		}

		if b.count >= maxRequests {
			retryAfter := int(time.Until(b.resetAt).Seconds())
			if retryAfter < 1 {
				retryAfter = 1
			}
			mu.Unlock()
			c.AbortWithStatusJSON(http.StatusTooManyRequests, gin.H{
				"error":       "Demasiadas solicitudes. Intenta nuevamente en unos segundos.",
				"code":        "RATE_LIMIT_EXCEEDED",
				"retry_after": retryAfter,
			})
			return
		}

		b.count++
		mu.Unlock()
		c.Next()
	}
}

// SecurityHeadersMiddleware adds baseline HTTP security headers to all responses.
func SecurityHeadersMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Writer.Header().Set("X-Content-Type-Options", "nosniff")
		c.Writer.Header().Set("X-Frame-Options", "DENY")
		c.Writer.Header().Set("Referrer-Policy", "no-referrer")
		c.Next()
	}
}
