import type { Track } from "@/shared/types";
import { log } from "@/shared/utils/logger";

export type OfflineSyncActionType =
  | "LIKE_TRACK"
  | "UNLIKE_TRACK"
  | "CREATE_PLAYLIST"
  | "UPDATE_PLAYLIST"
  | "DELETE_PLAYLIST"
  | "ADD_PLAYLIST_TRACK"
  | "ADD_PLAYLIST_TRACKS_BATCH"
  | "REMOVE_PLAYLIST_TRACK";

export interface OfflineSyncPayload {
  trackId?: string;
  track?: Track | any;
  playlistId?: string;
  itemId?: string;
  title?: string;
  description?: string | null;
  isPublic?: boolean;
  position?: number;
  addedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  tracks?: any[];
}

export interface OfflineSyncItem {
  id: string;
  type: OfflineSyncActionType;
  payload: OfflineSyncPayload;
  createdAt: number;
  attempts: number;
}

const STORAGE_KEY = "spoplayer_offline_sync_queue";
const MAX_ATTEMPTS = 8;

function getDedupeKey(type: OfflineSyncActionType, payload: OfflineSyncPayload): string | null {
  switch (type) {
    case "LIKE_TRACK":
    case "UNLIKE_TRACK":
      return payload.trackId ? `like:${payload.trackId}` : null;
    case "UPDATE_PLAYLIST":
      return payload.playlistId ? `pl_update:${payload.playlistId}` : null;
    case "DELETE_PLAYLIST":
      return payload.playlistId ? `pl_delete:${payload.playlistId}` : null;
    case "ADD_PLAYLIST_TRACK":
    case "REMOVE_PLAYLIST_TRACK":
      return payload.playlistId
        ? `pt:${payload.playlistId}:${payload.itemId || payload.trackId || ""}`
        : null;
    default:
      return null;
  }
}

class OfflineSyncQueue {
  private isProcessing = false;

  public getQueue(): OfflineSyncItem[] {
    if (typeof window === "undefined" || !window.localStorage) return [];
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  public saveQueue(items: OfflineSyncItem[]): void {
    if (typeof window === "undefined" || !window.localStorage) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {}
  }

  public getPendingUnlikeIds(): Set<string> {
    const set = new Set<string>();
    for (const item of this.getQueue()) {
      if (item.type === "UNLIKE_TRACK" && item.payload.trackId) {
        set.add(item.payload.trackId);
      }
    }
    return set;
  }

  public getPendingDeletedPlaylistIds(): Set<string> {
    const set = new Set<string>();
    for (const item of this.getQueue()) {
      if (item.type === "DELETE_PLAYLIST" && item.payload.playlistId) {
        set.add(item.payload.playlistId);
      }
    }
    return set;
  }

  public enqueue(type: OfflineSyncActionType, payload: OfflineSyncPayload): void {
    const queue = this.getQueue();
    const dedupeKey = getDedupeKey(type, payload);

    const filtered = queue.filter((item) => {
      // Deleting a playlist supersedes any earlier pending operations for that playlist
      if (
        type === "DELETE_PLAYLIST" &&
        payload.playlistId &&
        item.payload.playlistId === payload.playlistId
      ) {
        return false;
      }
      if (dedupeKey && getDedupeKey(item.type, item.payload) === dedupeKey) {
        return false;
      }
      return true;
    });

    filtered.push({
      id: `sync_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      type,
      payload,
      createdAt: Date.now(),
      attempts: 0,
    });
    this.saveQueue(filtered);
    log("cyan", "offlineSync", `queued action ${type} for ${payload.playlistId || payload.trackId || "item"}`);
  }

  public async processQueue(executor: (item: OfflineSyncItem) => Promise<boolean>): Promise<void> {
    if (this.isProcessing) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) return;

    const queue = this.getQueue();
    if (queue.length === 0) return;

    this.isProcessing = true;
    log("cyan", "offlineSync", `processing ${queue.length} pending offline actions`);

    const remaining: OfflineSyncItem[] = [];

    try {
      for (const item of queue) {
        try {
          const success = await executor(item);
          if (!success) {
            item.attempts += 1;
            if (item.attempts < MAX_ATTEMPTS) {
              remaining.push(item);
            } else {
              log("yellow", "offlineSync", `dropping action ${item.type} after ${MAX_ATTEMPTS} failed attempts`);
            }
          }
        } catch {
          item.attempts += 1;
          if (item.attempts < MAX_ATTEMPTS) {
            remaining.push(item);
          }
        }
      }
    } finally {
      this.saveQueue(remaining);
      this.isProcessing = false;
    }
  }

  public clear(): void {
    if (typeof window === "undefined" || !window.localStorage) return;
    window.localStorage.removeItem(STORAGE_KEY);
  }
}

export const offlineSyncQueue = new OfflineSyncQueue();
