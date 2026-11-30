import { supabase } from "@/lib/supabase";

let cachedToken: string | null = null;

supabase.auth.onAuthStateChange((_event, session) => {
  cachedToken = session?.access_token ?? null;
});

export function getApiBaseUrl(): string {
  const raw = (process.env.EXPO_PUBLIC_API_URL || "").trim().replace(/\/+$/, "");
  if (raw) {
    if (!__DEV__ && !raw.startsWith("https://")) {
      throw new Error("EXPO_PUBLIC_API_URL debe usar HTTPS en producción.");
    }
    return raw;
  }
  if (!__DEV__) {
    throw new Error("EXPO_PUBLIC_API_URL no está configurada.");
  }
  return "http://10.0.2.2:8080";
}

function getOrigin(urlStr: string): string {
  try {
    return new URL(urlStr).origin;
  } catch {
    return "";
  }
}

async function getAccessToken(): Promise<string | null> {
  if (cachedToken) return cachedToken;
  const {
    data: { session },
  } = await supabase.auth.getSession();
  cachedToken = session?.access_token ?? null;
  return cachedToken;
}

export interface SafeFetchResult<T = unknown> {
  ok: boolean;
  status: number;
  data: T | null;
  error?: string;
  isUnauthorized?: boolean;
}

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const DATE_KEYS = new Set([
  "date",
  "deadline",
  "start_date",
  "next_due_date",
  "last_processed_date",
  "expires_at",
]);

function normalizeJsonBodyDates(body: BodyInit | null | undefined): BodyInit | null | undefined {
  if (typeof body !== "string") return body;
  const trimmed = body.trim();
  if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) return body;
  try {
    const parsed = JSON.parse(trimmed);
    const walk = (node: unknown): unknown => {
      if (Array.isArray(node)) return node.map(walk);
      if (node && typeof node === "object") {
        const out: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
          if (DATE_KEYS.has(k) && typeof v === "string" && DATE_ONLY_REGEX.test(v.trim())) {
            out[k] = `${v.trim()}T12:00:00.000Z`;
          } else {
            out[k] = walk(v);
          }
        }
        return out;
      }
      return node;
    };
    return JSON.stringify(walk(parsed));
  } catch {
    return body;
  }
}

export async function safeFetch<T = unknown>(
  endpoint: string,
  options: RequestInit & { timeoutMs?: number } = {}
): Promise<SafeFetchResult<T>> {
  let baseUrl: string;
  try {
    baseUrl = getApiBaseUrl();
  } catch (err) {
    return {
      ok: false,
      status: 0,
      data: null,
      error: err instanceof Error ? err.message : "URL de servidor inválida.",
    };
  }

  const url = endpoint.startsWith("http")
    ? endpoint
    : `${baseUrl}${endpoint.startsWith("/") ? "" : "/"}${endpoint}`;

  const sameOriginAsApi = getOrigin(url) === getOrigin(baseUrl);
  const timeout = options.timeoutMs ?? 15000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    const token = sameOriginAsApi ? await getAccessToken() : null;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...((options.headers as Record<string, string>) ?? {}),
    };
    if (token && sameOriginAsApi) {
      headers.Authorization = `Bearer ${token}`;
    }

    const normalizedBody = sameOriginAsApi
      ? normalizeJsonBodyDates(options.body)
      : options.body;

    const res = await fetch(url, {
      ...options,
      body: normalizedBody,
      headers,
      signal: controller.signal,
    });

    clearTimeout(timer);

    if (res.status === 401) {
      cachedToken = null;
      // Attempt one silent session refresh (essential after returning from offline mode)
      if (sameOriginAsApi && !(options as { _retried?: boolean })._retried) {
        const { data: refreshed } = await supabase.auth.refreshSession().catch(() => ({ data: { session: null } }));
        if (refreshed?.session?.access_token) {
          cachedToken = refreshed.session.access_token;
          return safeFetch<T>(endpoint, {
            ...options,
            ...({ _retried: true } as object),
          });
        }
      }
      return {
        ok: false,
        status: 401,
        data: null,
        error: "Sesión expirada. Inicia sesión nuevamente.",
        isUnauthorized: true,
      };
    }

    if (res.status === 204) {
      return { ok: true, status: 204, data: null };
    }

    const text = await res.text();
    let parsed: unknown = null;
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = text;
      }
    }

    if (!res.ok) {
      let errorMsg = `Error HTTP ${res.status}`;
      if (parsed && typeof parsed === "object") {
        if ("error" in parsed && (parsed as { error?: unknown }).error) {
          errorMsg = String((parsed as { error: unknown }).error);
        } else if ("message" in parsed && (parsed as { message?: unknown }).message) {
          errorMsg = String((parsed as { message: unknown }).message);
        }
      }
      return {
        ok: false,
        status: res.status,
        data: null,
        error: errorMsg,
      };
    }

    return {
      ok: true,
      status: res.status,
      data: parsed as T,
    };
  } catch (err: unknown) {
    clearTimeout(timer);
    if (err instanceof Error && err.name === "AbortError") {
      return {
        ok: false,
        status: 0,
        data: null,
        error: "Tiempo de espera agotado al conectar con el servidor.",
      };
    }
    return {
      ok: false,
      status: 0,
      data: null,
      error: "No se pudo conectar con el servidor. Verifica tu conexión.",
    };
  }
}
