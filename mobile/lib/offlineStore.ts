import AsyncStorage from "@react-native-async-storage/async-storage";
import { safeFetch, SafeFetchResult } from "@/lib/api";
import { supabase } from "@/lib/supabase";

export type OfflineResource = "expenses" | "incomes" | "goals" | "categories";

export interface OfflineOperation {
  opId: string;
  resource: OfflineResource;
  method: "POST" | "PUT" | "DELETE";
  endpoint: string;
  targetId: string;
  payload?: Record<string, unknown>;
  createdAt: string;
}

export interface SyncSnapshot {
  isOffline: boolean;
  isSyncing: boolean;
  pendingCount: number;
  lastSyncedAt: string | null;
}

const CACHE_PREFIX = "fintrack_offline_cache_v1_";
const OUTBOX_PREFIX = "fintrack_offline_outbox_v1_";
const MAX_CACHED_ITEMS = 1000;
const RESOURCES: OfflineResource[] = ["expenses", "incomes", "goals", "categories"];

let activeUserId: string | null = null;
let isOfflineState = false;
let isSyncingState = false;
let pendingCountState = 0;
let lastSyncedAtState: string | null = null;
export interface FlushOutboxResult {
  synced: number;
  remaining: number;
  reconnected: boolean;
}

let flushPromise: Promise<FlushOutboxResult> | null = null;

type SyncListener = (snapshot: SyncSnapshot) => void;
const listeners = new Set<SyncListener>();

supabase.auth.onAuthStateChange((_event, session) => {
  activeUserId = session?.user?.id ?? null;
  refreshPendingCount().catch(() => {});
});

async function getCurrentUserId(): Promise<string | null> {
  if (activeUserId) return activeUserId;
  const {
    data: { session },
  } = await supabase.auth.getSession();
  activeUserId = session?.user?.id ?? null;
  return activeUserId;
}

function cacheKey(uid: string, resource: OfflineResource): string {
  return `${CACHE_PREFIX}${uid}_${resource}`;
}

function outboxKey(uid: string): string {
  return `${OUTBOX_PREFIX}${uid}`;
}

function emitState() {
  const snap: SyncSnapshot = {
    isOffline: isOfflineState,
    isSyncing: isSyncingState,
    pendingCount: pendingCountState,
    lastSyncedAt: lastSyncedAtState,
  };
  listeners.forEach((fn) => fn(snap));
}

export function subscribeSyncState(fn: SyncListener): () => void {
  listeners.add(fn);
  fn({
    isOffline: isOfflineState,
    isSyncing: isSyncingState,
    pendingCount: pendingCountState,
    lastSyncedAt: lastSyncedAtState,
  });
  return () => {
    listeners.delete(fn);
  };
}

export function setOfflineFlag(offline: boolean) {
  if (isOfflineState !== offline) {
    isOfflineState = offline;
    emitState();
  }
}

export function isLocalTempId(id: string): boolean {
  return id.startsWith("local_");
}

export function makeLocalTempId(prefix: string): string {
  return `local_${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Go backend expects RFC3339 timestamps for time.Time fields (`date`, `deadline`).
 * Converts plain YYYY-MM-DD strings to YYYY-MM-DDT12:00:00.000Z cleanly.
 */
export function toApiTimestamp(value?: string | Date | null): string | undefined {
  if (!value) return undefined;
  if (value instanceof Date) return value.toISOString();
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return `${trimmed}T12:00:00.000Z`;
  }
  return trimmed;
}

export function normalizePayloadDates<T extends Record<string, unknown>>(payload: T): T {
  const copy: Record<string, unknown> = { ...payload };
  for (const key of ["date", "deadline", "start_date", "next_due_date", "last_processed_date", "expires_at"]) {
    if (typeof copy[key] === "string") {
      copy[key] = toApiTimestamp(copy[key] as string);
    }
  }
  return copy as T;
}

export async function readResourceCache<T>(resource: OfflineResource): Promise<T[] | null> {
  const uid = await getCurrentUserId();
  if (!uid) return null;
  try {
    const raw = await AsyncStorage.getItem(cacheKey(uid, resource));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : null;
  } catch {
    return null;
  }
}

export async function writeResourceCache<T>(resource: OfflineResource, items: T[]): Promise<void> {
  const uid = await getCurrentUserId();
  if (!uid) return;
  try {
    const capped = items.length > MAX_CACHED_ITEMS ? items.slice(0, MAX_CACHED_ITEMS) : items;
    await AsyncStorage.setItem(cacheKey(uid, resource), JSON.stringify(capped));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export async function readOutbox(): Promise<OfflineOperation[]> {
  const uid = await getCurrentUserId();
  if (!uid) return [];
  try {
    const raw = await AsyncStorage.getItem(outboxKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OfflineOperation[]) : [];
  } catch {
    return [];
  }
}

async function writeOutbox(ops: OfflineOperation[]): Promise<void> {
  const uid = await getCurrentUserId();
  if (!uid) return;
  if (ops.length === 0) {
    await AsyncStorage.removeItem(outboxKey(uid)).catch(() => {});
  } else {
    await AsyncStorage.setItem(outboxKey(uid), JSON.stringify(ops)).catch(() => {});
  }
  pendingCountState = ops.length;
  emitState();
}

export async function refreshPendingCount(): Promise<number> {
  const ops = await readOutbox();
  pendingCountState = ops.length;
  emitState();
  return ops.length;
}

/**
 * Enqueues an offline mutation while coalescing chained operations on the same item
 * so local temp IDs never produce broken PUT/DELETE requests on sync.
 */
export async function enqueueOperation(
  op: Omit<OfflineOperation, "opId" | "createdAt">
): Promise<void> {
  const ops = await readOutbox();
  const next: OfflineOperation[] = [...ops];

  if (op.method === "PUT") {
    const existingCreateIdx = next.findIndex(
      (item) => item.resource === op.resource && item.method === "POST" && item.targetId === op.targetId
    );
    if (existingCreateIdx !== -1) {
      next[existingCreateIdx] = {
        ...next[existingCreateIdx],
        payload: { ...(next[existingCreateIdx].payload ?? {}), ...(op.payload ?? {}) },
      };
      await writeOutbox(next);
      return;
    }

    const existingPutIdx = next.findIndex(
      (item) => item.resource === op.resource && item.method === "PUT" && item.targetId === op.targetId
    );
    if (existingPutIdx !== -1) {
      next[existingPutIdx] = {
        ...next[existingPutIdx],
        payload: { ...(next[existingPutIdx].payload ?? {}), ...(op.payload ?? {}) },
      };
      await writeOutbox(next);
      return;
    }
  }

  if (op.method === "DELETE") {
    // If deleting an item that was created offline and never synced, just cancel its pending POST
    if (isLocalTempId(op.targetId)) {
      const filtered = next.filter(
        (item) => !(item.resource === op.resource && item.targetId === op.targetId)
      );
      await writeOutbox(filtered);
      return;
    }
    // Remove any pending PUT for this server ID before enqueuing DELETE
    const filtered = next.filter(
      (item) => !(item.resource === op.resource && item.method === "PUT" && item.targetId === op.targetId)
    );
    filtered.push({
      ...op,
      opId: makeLocalTempId("op"),
      createdAt: new Date().toISOString(),
    });
    await writeOutbox(filtered);
    return;
  }

  next.push({
    ...op,
    opId: makeLocalTempId("op"),
    createdAt: new Date().toISOString(),
  });
  await writeOutbox(next);
}

/**
 * Replays queued operations in FIFO order against the backend.
 * Removes each operation from local storage immediately upon 2xx success.
 */
export async function flushOutbox(): Promise<FlushOutboxResult> {
  if (flushPromise) return flushPromise;

  flushPromise = (async () => {
    const wasOffline = isOfflineState;
    const ops = await readOutbox();
    if (ops.length === 0) {
      pendingCountState = 0;
      if (isOfflineState) {
        const ping = await safeFetch<{ status?: string }>("/health", {
          method: "GET",
          timeoutMs: 4500,
        });
        if (ping.ok) {
          isOfflineState = false;
          lastSyncedAtState = new Date().toISOString();
          emitState();
          return { synced: 0, remaining: 0, reconnected: true };
        }
      }
      emitState();
      return { synced: 0, remaining: 0, reconnected: false };
    }

    isSyncingState = true;
    emitState();

    let synced = 0;
    const remaining: OfflineOperation[] = [];

    for (let i = 0; i < ops.length; i++) {
      const op = ops[i];
      const normalizedPayload = op.payload ? normalizePayloadDates(op.payload) : undefined;
      const res: SafeFetchResult<Record<string, unknown>> = await safeFetch(op.endpoint, {
        method: op.method,
        body: normalizedPayload ? JSON.stringify(normalizedPayload) : undefined,
      });

      if (res.ok) {
        synced++;
        isOfflineState = false;
        // If POST returned a server record with real ID, replace temp ID in local cache
        if (op.method === "POST" && res.data && typeof res.data === "object" && "id" in res.data) {
          const cached = await readResourceCache<{ id: string }>(op.resource);
          if (cached) {
            const updated = cached.map((row) =>
              row.id === op.targetId ? (res.data as { id: string }) : row
            );
            await writeResourceCache(op.resource, updated);
          }
        }
        continue;
      }

      // Drop only idempotent 404 on DELETE (already deleted on server)
      if (op.method === "DELETE" && res.status === 404) {
        synced++;
        continue;
      }

      // Network / server unreachable / rate-limit / auth -> stop flushing and preserve order
      if (res.status === 0 || res.status >= 500 || res.status === 429 || res.isUnauthorized) {
        if (res.status === 0) {
          isOfflineState = true;
        }
        remaining.push(...ops.slice(i));
        break;
      }

      // Keep any unexpected 4xx POST/PUT in remaining instead of silently losing user data
      remaining.push(op);
    }

    await writeOutbox(remaining);
    if (remaining.length === 0 && synced > 0) {
      lastSyncedAtState = new Date().toISOString();
      isOfflineState = false;
    }
    isSyncingState = false;
    emitState();

    return {
      synced,
      remaining: remaining.length,
      reconnected: wasOffline && !isOfflineState,
    };
  })();

  try {
    return await flushPromise;
  } finally {
    flushPromise = null;
  }
}

/**
 * Applies any pending local outbox changes on top of fresh server data
 * so unsynced offline items never disappear during a read.
 */
export async function mergePendingIntoList<T extends { id: string }>(
  resource: OfflineResource,
  serverItems: T[]
): Promise<T[]> {
  const ops = (await readOutbox()).filter((o) => o.resource === resource);
  if (ops.length === 0) return serverItems;

  let merged = [...serverItems];
  for (const op of ops) {
    if (op.method === "POST" && op.payload) {
      if (!merged.some((item) => item.id === op.targetId)) {
        merged = [{ id: op.targetId, ...(op.payload as object) } as T, ...merged];
      }
    } else if (op.method === "PUT" && op.payload) {
      merged = merged.map((item) =>
        item.id === op.targetId ? ({ ...item, ...(op.payload as object) } as T) : item
      );
    } else if (op.method === "DELETE") {
      merged = merged.filter((item) => item.id !== op.targetId);
    }
  }
  return merged;
}

export async function clearUserOfflineData(uid?: string | null): Promise<void> {
  const targetUid = uid ?? (await getCurrentUserId());
  if (!targetUid) return;
  const keys = [
    ...RESOURCES.map((r) => cacheKey(targetUid, r)),
    outboxKey(targetUid),
  ];
  await AsyncStorage.multiRemove(keys).catch(() => {});
  pendingCountState = 0;
  emitState();
}

export async function clearUserCacheOnly(uid?: string | null): Promise<void> {
  const targetUid = uid ?? (await getCurrentUserId());
  if (!targetUid) return;
  const keys = RESOURCES.map((r) => cacheKey(targetUid, r));
  await AsyncStorage.multiRemove(keys).catch(() => {});
}

export async function getOfflineStorageBytes(uid?: string | null): Promise<number> {
  const targetUid = uid ?? (await getCurrentUserId());
  if (!targetUid) return 0;
  const keys = [
    ...RESOURCES.map((r) => cacheKey(targetUid, r)),
    outboxKey(targetUid),
  ];
  try {
    const entries = await AsyncStorage.multiGet(keys);
    return entries.reduce((sum, [, val]) => sum + (val ? val.length : 0), 0);
  } catch {
    return 0;
  }
}

export interface OfflineCrudClient<T extends { id: string }, CreateInput, UpdateInput> {
  list: () => Promise<SafeFetchResult<T[]>>;
  create: (data: CreateInput) => Promise<SafeFetchResult<T>>;
  update: (id: string, data: UpdateInput) => Promise<SafeFetchResult<T>>;
  remove: (id: string) => Promise<SafeFetchResult<{ message: string }>>;
}

/**
 * Reusable offline-first CRUD factory for any REST resource backed by offlineStore.
 * Eliminates duplicated cache/outbox/optimistic logic across services.
 */
export function createOfflineCrud<
  T extends { id: string },
  CreateInput extends object,
  UpdateInput extends object,
>(config: {
  resource: OfflineResource;
  endpoint: string;
  tempIdPrefix: string;
}): OfflineCrudClient<T, CreateInput, UpdateInput> {
  const { resource, endpoint, tempIdPrefix } = config;

  return {
    async list(): Promise<SafeFetchResult<T[]>> {
      const res = await safeFetch<T[]>(endpoint);
      if (res.ok && Array.isArray(res.data)) {
        setOfflineFlag(false);
        const merged = await mergePendingIntoList(resource, res.data);
        await writeResourceCache(resource, merged);
        return { ...res, data: merged };
      }
      if (res.status === 0) {
        setOfflineFlag(true);
        const cached = await readResourceCache<T>(resource);
        if (cached) {
          return { ok: true, status: 200, data: cached };
        }
      }
      return res;
    },

    async create(data: CreateInput): Promise<SafeFetchResult<T>> {
      const normalized = normalizePayloadDates(
        data as unknown as Record<string, unknown>
      ) as unknown as CreateInput;
      const res = await safeFetch<T>(endpoint, {
        method: "POST",
        body: JSON.stringify(normalized),
      });
      if (res.ok && res.data) {
        setOfflineFlag(false);
        const cached = (await readResourceCache<T>(resource)) ?? [];
        await writeResourceCache(resource, [
          res.data,
          ...cached.filter((item) => item.id !== res.data!.id),
        ]);
        return res;
      }
      if (res.status === 0) {
        setOfflineFlag(true);
        const tempId = makeLocalTempId(tempIdPrefix);
        const optimistic = { ...(normalized as object), id: tempId } as T;
        const cached = (await readResourceCache<T>(resource)) ?? [];
        await writeResourceCache(resource, [optimistic, ...cached]);
        await enqueueOperation({
          resource,
          method: "POST",
          endpoint,
          targetId: tempId,
          payload: normalized as unknown as Record<string, unknown>,
        });
        return { ok: true, status: 200, data: optimistic };
      }
      return res;
    },

    async update(id: string, data: UpdateInput): Promise<SafeFetchResult<T>> {
      const normalized = normalizePayloadDates(
        data as unknown as Record<string, unknown>
      ) as unknown as UpdateInput;

      const applyLocalUpdate = async (): Promise<T> => {
        const cached = (await readResourceCache<T>(resource)) ?? [];
        let updatedItem = { ...(normalized as object), id } as T;
        const next = cached.map((item) => {
          if (item.id !== id) return item;
          updatedItem = { ...item, ...(normalized as object) } as T;
          return updatedItem;
        });
        await writeResourceCache(resource, next);
        return updatedItem;
      };

      const itemEndpoint = `${endpoint}/${id}`;
      if (isLocalTempId(id)) {
        const updated = await applyLocalUpdate();
        await enqueueOperation({
          resource,
          method: "PUT",
          endpoint: itemEndpoint,
          targetId: id,
          payload: normalized as unknown as Record<string, unknown>,
        });
        return { ok: true, status: 200, data: updated };
      }

      const res = await safeFetch<T>(itemEndpoint, {
        method: "PUT",
        body: JSON.stringify(normalized),
      });
      if (res.ok) {
        setOfflineFlag(false);
        await applyLocalUpdate();
        return res;
      }
      if (res.status === 0) {
        setOfflineFlag(true);
        const updated = await applyLocalUpdate();
        await enqueueOperation({
          resource,
          method: "PUT",
          endpoint: itemEndpoint,
          targetId: id,
          payload: normalized as unknown as Record<string, unknown>,
        });
        return { ok: true, status: 200, data: updated };
      }
      return res;
    },

    async remove(id: string): Promise<SafeFetchResult<{ message: string }>> {
      const removeLocal = async () => {
        const cached = (await readResourceCache<T>(resource)) ?? [];
        await writeResourceCache(
          resource,
          cached.filter((item) => item.id !== id)
        );
      };

      const itemEndpoint = `${endpoint}/${id}`;
      if (isLocalTempId(id)) {
        await removeLocal();
        await enqueueOperation({
          resource,
          method: "DELETE",
          endpoint: itemEndpoint,
          targetId: id,
        });
        return { ok: true, status: 200, data: { message: "Eliminado localmente" } };
      }

      const res = await safeFetch<{ message: string }>(itemEndpoint, {
        method: "DELETE",
      });
      if (res.ok) {
        setOfflineFlag(false);
        await removeLocal();
        return res;
      }
      if (res.status === 0) {
        setOfflineFlag(true);
        await removeLocal();
        await enqueueOperation({
          resource,
          method: "DELETE",
          endpoint: itemEndpoint,
          targetId: id,
        });
        return { ok: true, status: 200, data: { message: "Eliminado localmente" } };
      }
      return res;
    },
  };
}
