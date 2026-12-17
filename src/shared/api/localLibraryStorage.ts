/**
 * localLibraryStorage.ts
 * Almacenamiento local rápido (caché en memoria + persistencia en IndexedDB).
 * Migra automáticamente cualquier dato legacy de localStorage a IndexedDB,
 * evita el límite de 5 MB, compacta snapshots y genera UUIDs reales compatibles con PostgreSQL.
 */

import type { ApiTrack } from "@/shared/api";
import { spoplayerDb } from "@/shared/storage/spoplayerDb";

const LEGACY_LIKES_KEY = "spoplayer:local:likes";
const LEGACY_PLAYLISTS_KEY = "spoplayer:local:playlists";
const LEGACY_PLAYLIST_TRACKS_KEY = "spoplayer:local:playlist_tracks";
const MIGRATED_FLAG_KEY = "spoplayer:local:idb_migrated_v1";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value?: string | null): boolean {
  return Boolean(value && UUID_REGEX.test(value));
}

export function generateUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function compactTrackSnapshot(raw: any, fallbackTrackId?: string): ApiTrack {
  const id = String(raw?.id || fallbackTrackId || "");
  let artists: { id: string; name: string }[] = [{ id: "unknown", name: "Artista desconocido" }];

  if (Array.isArray(raw?.artists) && raw.artists.length > 0) {
    artists = raw.artists
      .filter((a: any) => a && typeof a.name === "string")
      .slice(0, 6)
      .map((a: any) => ({ id: String(a.id || "unknown"), name: String(a.name) }));
  } else if (Array.isArray(raw?.artistList) && raw.artistList.length > 0) {
    artists = raw.artistList
      .filter((a: any) => a && typeof a.name === "string")
      .slice(0, 6)
      .map((a: any) => ({ id: String(a.id || "unknown"), name: String(a.name) }));
  } else if (typeof raw?.artists === "string" && raw.artists.trim()) {
    artists = [{ id: String(raw?.artistId || "unknown"), name: raw.artists.trim() }];
  }

  const cover =
    raw?.cover && typeof raw.cover.url === "string" && raw.cover.url
      ? {
          url: raw.cover.url,
          width: typeof raw.cover.width === "number" ? raw.cover.width : 544,
          height: typeof raw.cover.height === "number" ? raw.cover.height : 544,
          ...(typeof raw.cover.fallbackUrl === "string" && raw.cover.fallbackUrl
            ? { fallbackUrl: raw.cover.fallbackUrl }
            : {}),
        }
      : typeof raw?.coverUrl === "string" && raw.coverUrl
        ? { url: raw.coverUrl, width: 544, height: 544 }
        : undefined;

  const album =
    raw?.album && (raw.album.id || raw.album.title)
      ? {
          id: String(raw.album.id || ""),
          title: String(raw.album.title || ""),
        }
      : undefined;

  return {
    id,
    title: typeof raw?.title === "string" && raw.title.trim() ? raw.title : "Canción",
    artists: artists.length > 0 ? artists : [{ id: "unknown", name: "Artista desconocido" }],
    durationMs: typeof raw?.durationMs === "number" && Number.isFinite(raw.durationMs) ? raw.durationMs : 0,
    ...(cover ? { cover } : {}),
    ...(album ? { album } : {}),
    ...(typeof raw?.explicit === "boolean" ? { explicit: raw.explicit } : {}),
  };
}

export interface StoredLike {
  trackId: string;
  trackData: ApiTrack;
  createdAt: string;
}

export interface StoredPlaylist {
  id: string;
  title: string;
  description?: string;
  isPublic?: boolean;
  coverUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoredPlaylistTrack {
  id: string;
  playlistId: string;
  trackId: string;
  trackData: ApiTrack;
  position: number;
  addedAt: string;
}

function safeReadLegacy<T>(key: string, fallback: T): T {
  if (typeof window === "undefined" || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

class LocalLibraryStore {
  private initialized = false;
  private hydrationPromise: Promise<void> | null = null;
  private likes: StoredLike[] = [];
  private playlists: StoredPlaylist[] = [];
  private playlistTracks: StoredPlaylistTrack[] = [];

  // Track keys modified locally before initial IndexedDB hydration finishes
  private dirtyLikeIds = new Set<string>();
  private dirtyPlaylistIds = new Set<string>();
  private dirtyTrackIds = new Set<string>();

  private ensureInitSync(): void {
    if (this.initialized) return;
    this.initialized = true;

    const legacyLikes = safeReadLegacy<StoredLike[]>(LEGACY_LIKES_KEY, []);
    const legacyPlaylists = safeReadLegacy<StoredPlaylist[]>(LEGACY_PLAYLISTS_KEY, []);
    const legacyTracks = safeReadLegacy<StoredPlaylistTrack[]>(LEGACY_PLAYLIST_TRACKS_KEY, []);

    if (legacyLikes.length > 0) {
      this.likes = legacyLikes.map((l) => ({
        ...l,
        trackData: compactTrackSnapshot(l.trackData, l.trackId),
      }));
    }
    if (legacyPlaylists.length > 0) {
      this.playlists = legacyPlaylists;
    }
    if (legacyTracks.length > 0) {
      this.playlistTracks = legacyTracks.map((t) => ({
        ...t,
        trackData: compactTrackSnapshot(t.trackData, t.trackId),
      }));
    }

    if (typeof window !== "undefined") {
      void this.hydrateFromIdb();
    }
  }

  public async hydrateFromIdb(): Promise<void> {
    this.ensureInitSync();
    if (this.hydrationPromise) return this.hydrationPromise;

    this.hydrationPromise = (async () => {
      try {
        const [idbLikes, idbPlaylists, idbTracks] = await Promise.all([
          spoplayerDb.getAllRecords<StoredLike>("library_likes"),
          spoplayerDb.getAllRecords<StoredPlaylist>("library_playlists"),
          spoplayerDb.getAllRecords<StoredPlaylistTrack>("library_playlist_tracks"),
        ]);

        const hadLegacy =
          this.likes.length > 0 || this.playlists.length > 0 || this.playlistTracks.length > 0;
        const alreadyMigrated =
          typeof window !== "undefined" && window.localStorage?.getItem(MIGRATED_FLAG_KEY) === "1";

        let changed = false;

        // Merge IDB likes with in-memory mirror
        if (idbLikes.length > 0) {
          const merged = new Map<string, StoredLike>();
          for (const item of idbLikes) {
            merged.set(item.trackId, item);
          }
          for (const mem of this.likes) {
            if (!merged.has(mem.trackId) || this.dirtyLikeIds.has(mem.trackId)) {
              merged.set(mem.trackId, mem);
            }
          }
          const nextLikes = Array.from(merged.values()).sort((a, b) =>
            b.createdAt.localeCompare(a.createdAt),
          );
          if (nextLikes.length !== this.likes.length) changed = true;
          this.likes = nextLikes;
        }

        // Merge IDB playlists with in-memory mirror
        if (idbPlaylists.length > 0) {
          const merged = new Map<string, StoredPlaylist>();
          for (const item of idbPlaylists) {
            merged.set(item.id, item);
          }
          for (const mem of this.playlists) {
            if (!merged.has(mem.id) || this.dirtyPlaylistIds.has(mem.id)) {
              merged.set(mem.id, mem);
            }
          }
          const nextPlaylists = Array.from(merged.values()).sort((a, b) =>
            b.updatedAt.localeCompare(a.updatedAt),
          );
          if (nextPlaylists.length !== this.playlists.length) changed = true;
          this.playlists = nextPlaylists;
        }

        // Merge IDB playlist tracks with in-memory mirror
        if (idbTracks.length > 0) {
          const merged = new Map<string, StoredPlaylistTrack>();
          for (const item of idbTracks) {
            merged.set(item.id, item);
          }
          for (const mem of this.playlistTracks) {
            if (!merged.has(mem.id) || this.dirtyTrackIds.has(mem.id)) {
              merged.set(mem.id, mem);
            }
          }
          const nextTracks = Array.from(merged.values()).sort((a, b) => a.position - b.position);
          if (nextTracks.length !== this.playlistTracks.length) changed = true;
          this.playlistTracks = nextTracks;
        }

        // Migrate legacy localStorage data into IndexedDB once and free up localStorage space
        if (hadLegacy && !alreadyMigrated) {
          await Promise.all([
            spoplayerDb.putRecordsBatch("library_likes", this.likes),
            spoplayerDb.putRecordsBatch("library_playlists", this.playlists),
            spoplayerDb.putRecordsBatch("library_playlist_tracks", this.playlistTracks),
          ]);
          try {
            window.localStorage?.removeItem(LEGACY_LIKES_KEY);
            window.localStorage?.removeItem(LEGACY_PLAYLISTS_KEY);
            window.localStorage?.removeItem(LEGACY_PLAYLIST_TRACKS_KEY);
            window.localStorage?.setItem(MIGRATED_FLAG_KEY, "1");
          } catch {}
        }

        if (changed && typeof window !== "undefined") {
          window.dispatchEvent(new Event("library:changed"));
        }
      } catch {
        // Non-fatal: in-memory mirror remains functional even without IndexedDB
      }
    })();

    return this.hydrationPromise;
  }

  // ─── LIKES ──────────────────────────────────────────
  getLikes(): StoredLike[] {
    this.ensureInitSync();
    return this.likes;
  }

  likeTrack(trackId: string, trackData?: any): void {
    this.ensureInitSync();
    if (this.likes.some((l) => l.trackId === trackId)) return;

    const entry: StoredLike = {
      trackId,
      trackData: compactTrackSnapshot(trackData, trackId),
      createdAt: new Date().toISOString(),
    };
    this.likes.unshift(entry);
    this.dirtyLikeIds.add(trackId);
    void spoplayerDb.putRecord("library_likes", entry);
  }

  unlikeTrack(trackId: string): void {
    this.ensureInitSync();
    this.likes = this.likes.filter((l) => l.trackId !== trackId);
    this.dirtyLikeIds.add(trackId);
    void spoplayerDb.deleteRecord("library_likes", trackId);
  }

  // ─── PLAYLISTS ──────────────────────────────────────
  getPlaylists(): StoredPlaylist[] {
    this.ensureInitSync();
    return this.playlists;
  }

  getPlaylist(id: string): StoredPlaylist | undefined {
    this.ensureInitSync();
    return this.playlists.find((p) => p.id === id);
  }

  createPlaylist(input: { title: string; description?: string; isPublic?: boolean }): StoredPlaylist {
    this.ensureInitSync();
    const now = new Date().toISOString();
    const newPl: StoredPlaylist = {
      id: generateUuid(),
      title: input.title.trim(),
      description: input.description?.trim(),
      isPublic: input.isPublic ?? false,
      createdAt: now,
      updatedAt: now,
    };
    this.playlists.unshift(newPl);
    this.dirtyPlaylistIds.add(newPl.id);
    void spoplayerDb.putRecord("library_playlists", newPl);
    return newPl;
  }

  updatePlaylist(
    id: string,
    input: { title?: string; description?: string | null; isPublic?: boolean },
  ): StoredPlaylist | null {
    this.ensureInitSync();
    const idx = this.playlists.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    const current = this.playlists[idx];
    const updated: StoredPlaylist = {
      ...current,
      title: input.title !== undefined ? input.title.trim() : current.title,
      description:
        input.description !== undefined ? input.description?.trim() || undefined : current.description,
      isPublic: input.isPublic !== undefined ? input.isPublic : current.isPublic,
      updatedAt: new Date().toISOString(),
    };
    this.playlists[idx] = updated;
    this.dirtyPlaylistIds.add(id);
    void spoplayerDb.putRecord("library_playlists", updated);
    return updated;
  }

  deletePlaylist(id: string): void {
    this.ensureInitSync();
    this.playlists = this.playlists.filter((p) => p.id !== id);
    this.playlistTracks = this.playlistTracks.filter((t) => t.playlistId !== id);
    this.dirtyPlaylistIds.add(id);
    void spoplayerDb.deleteRecord("library_playlists", id);
    void spoplayerDb.deleteRecordsByIndex("library_playlist_tracks", "playlistId", id);
  }

  // ─── PLAYLIST TRACKS ────────────────────────────────
  getAllPlaylistTracks(): StoredPlaylistTrack[] {
    this.ensureInitSync();
    return this.playlistTracks;
  }

  getPlaylistTracks(playlistId: string): StoredPlaylistTrack[] {
    this.ensureInitSync();
    return this.playlistTracks.filter((t) => t.playlistId === playlistId);
  }

  addPlaylistTrack(playlistId: string, trackId: string, trackData?: any): StoredPlaylistTrack {
    this.ensureInitSync();
    const currentTracks = this.playlistTracks.filter((t) => t.playlistId === playlistId);
    const newTrack: StoredPlaylistTrack = {
      id: generateUuid(),
      playlistId,
      trackId,
      trackData: compactTrackSnapshot(trackData, trackId),
      position: currentTracks.length,
      addedAt: new Date().toISOString(),
    };
    this.playlistTracks.push(newTrack);
    this.dirtyTrackIds.add(newTrack.id);
    void spoplayerDb.putRecord("library_playlist_tracks", newTrack);
    this.updatePlaylist(playlistId, {});
    return newTrack;
  }

  addPlaylistTracksBatch(playlistId: string, tracks: any[]): number {
    this.ensureInitSync();
    const currentTracks = this.playlistTracks.filter((t) => t.playlistId === playlistId);
    let position = currentTracks.length;
    const inserted: StoredPlaylistTrack[] = [];
    const now = new Date().toISOString();

    for (const t of tracks) {
      const trackId = t?.id;
      if (!trackId) continue;
      const item: StoredPlaylistTrack = {
        id: generateUuid(),
        playlistId,
        trackId: String(trackId),
        trackData: compactTrackSnapshot(t, String(trackId)),
        position: position++,
        addedAt: now,
      };
      this.playlistTracks.push(item);
      this.dirtyTrackIds.add(item.id);
      inserted.push(item);
    }

    if (inserted.length > 0) {
      void spoplayerDb.putRecordsBatch("library_playlist_tracks", inserted);
    }
    this.updatePlaylist(playlistId, {});
    return inserted.length;
  }

  removePlaylistTrack(playlistId: string, itemIdOrTrackId: string): void {
    this.ensureInitSync();
    const toRemove = this.playlistTracks.filter(
      (t) => t.playlistId === playlistId && (t.id === itemIdOrTrackId || t.trackId === itemIdOrTrackId),
    );
    this.playlistTracks = this.playlistTracks.filter(
      (t) => !(t.playlistId === playlistId && (t.id === itemIdOrTrackId || t.trackId === itemIdOrTrackId)),
    );
    for (const item of toRemove) {
      this.dirtyTrackIds.add(item.id);
      void spoplayerDb.deleteRecord("library_playlist_tracks", item.id);
    }
    this.updatePlaylist(playlistId, {});
  }
}

export const localLibrary = new LocalLibraryStore();
