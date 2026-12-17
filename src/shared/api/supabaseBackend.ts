import { supabase } from "./supabase";
import type {
  ApiUserPlaylist,
  ApiUserPlaylistItem,
  ApiLikedTracksPage,
  ApiTrack,
  ApiTrackBase,
} from "./api";
import type {
  PublicUser,
  UpdateProfileInput,
} from "@/shared/contracts";
import {
  setAuthSession,
  getAuthSession,
  clearAuthSession,
  type AuthTokens,
  type AuthUser,
} from "./auth-session";
import { localLibrary, compactTrackSnapshot, isValidUuid } from "./localLibraryStorage";
import { offlineSyncQueue } from "@/shared/offline/offlineSyncQueue";

function mapSupabaseUser(user: any): PublicUser {
  const metadata = user.user_metadata || {};
  return {
    id: user.id,
    email: user.email,
    username: metadata.username || user.email?.split("@")[0] || "user",
    displayName: metadata.displayName || metadata.display_name || metadata.full_name || user.email?.split("@")[0] || "Usuario",
    avatarUrl: metadata.avatar_url || metadata.avatarUrl || null,
    bannerUrl: metadata.banner_url || metadata.bannerUrl || null,
    bio: metadata.bio || null,
    isPublic: true,
    showActivity: true,
    showHistory: true,
    showLikedTracks: true,
    participateLeaderboards: false,
  };
}

function sessionToAuthTokens(session: any): AuthTokens {
  const user = mapSupabaseUser(session.user);
  return {
    accessToken: session.access_token,
    refreshToken: session.refresh_token,
    accessTokenExpiresAt: new Date((session.expires_at || 0) * 1000).toISOString(),
    expiresAt: (session.expires_at || 0) * 1000,
    user,
  };
}

export const supabaseBackend = {
  isAvailable(): boolean {
    return Boolean(supabase);
  },

  async login(email: string, password: string): Promise<AuthTokens> {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error || !data.session) {
      throw new Error(error?.message || "Error al iniciar sesión");
    }
    const tokens = sessionToAuthTokens(data.session);
    setAuthSession(tokens);
    void syncPendingOfflineActions();
    return tokens;
  },

  async register(
    email: string,
    password: string,
    username: string,
    displayName: string,
  ): Promise<AuthTokens> {
    const cleanEmail = email.trim().toLowerCase();
    const cleanUsername = username.trim().toLowerCase();
    const cleanDisplayName = displayName.trim();

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          username: cleanUsername,
          displayName: cleanDisplayName,
        },
      },
    });

    if (error) {
      throw new Error(error.message);
    }

    if (!data.session) {
      const loginAttempt = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (loginAttempt.data.session) {
        const tokens = sessionToAuthTokens(loginAttempt.data.session);
        setAuthSession(tokens);
        return tokens;
      }
      const dummyUser: PublicUser = {
        id: data.user?.id || crypto.randomUUID(),
        email: cleanEmail,
        username: cleanUsername,
        displayName: cleanDisplayName,
      };
      const dummyTokens: AuthTokens = {
        accessToken: "pending",
        refreshToken: "pending",
        accessTokenExpiresAt: new Date(Date.now() + 86400000).toISOString(),
        user: dummyUser,
      };
      setAuthSession(dummyTokens);
      return dummyTokens;
    }

    const tokens = sessionToAuthTokens(data.session);
    setAuthSession(tokens);
    void syncPendingOfflineActions();
    return tokens;
  },

  async ensureSupabaseSession(): Promise<boolean> {
    const session = getAuthSession();
    if (!session?.accessToken || session.accessToken === "pending" || !session.refreshToken) {
      return false;
    }
    try {
      const { data } = await supabase.auth.getSession();
      if (!data?.session) {
        await supabase.auth.setSession({
          access_token: session.accessToken,
          refresh_token: session.refreshToken,
        });
      }
      return true;
    } catch {
      return false;
    }
  },

  async getMe(): Promise<AuthUser> {
    await this.ensureSupabaseSession();
    const session = getAuthSession();

    try {
      const { data, error } = await supabase.auth.getUser();
      if (!error && data?.user) {
        const mapped = mapSupabaseUser(data.user);

        // Also check user_settings for extra profile details
        try {
          const { data: row } = await supabase
            .from("user_settings")
            .select("settings")
            .eq("user_id", data.user.id)
            .maybeSingle();

          if (row?.settings?.profile) {
            const p = row.settings.profile;
            if (p.displayName) mapped.displayName = p.displayName;
            if (p.username) mapped.username = p.username;
            if (p.bio) mapped.bio = p.bio;
            if (p.avatarUrl) mapped.avatarUrl = p.avatarUrl;
            if (p.bannerUrl) mapped.bannerUrl = p.bannerUrl;
          }
        } catch {}

        return mapped;
      }
    } catch {}

    if (session?.user) {
      return session.user;
    }
    throw new Error("No autenticado");
  },

  async updateProfile(patch: UpdateProfileInput): Promise<PublicUser> {
    await this.ensureSupabaseSession();
    const session = getAuthSession();
    const currentStoredUser = session?.user;

    const updates: Record<string, unknown> = {};
    if (patch.displayName !== undefined) {
      updates.displayName = patch.displayName;
      updates.display_name = patch.displayName;
    }
    if (patch.username !== undefined) updates.username = patch.username;
    if (patch.avatarUrl !== undefined) {
      updates.avatar_url = patch.avatarUrl;
      updates.avatarUrl = patch.avatarUrl;
    }
    if (patch.bannerUrl !== undefined) {
      updates.banner_url = patch.bannerUrl;
      updates.bannerUrl = patch.bannerUrl;
    }
    if (patch.bio !== undefined) updates.bio = patch.bio;

    let updatedAuthUser: any = null;

    // 1. Try Supabase Auth user_metadata
    try {
      const { data, error } = await supabase.auth.updateUser({
        data: updates,
      });
      if (!error && data?.user) {
        updatedAuthUser = data.user;
      }
    } catch (err) {
      console.warn("[Supabase] updateUser warning:", err);
    }

    // 2. Try Supabase user_settings table
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from("user_settings").upsert({
          user_id: user.id,
          settings: {
            profile: {
              displayName: patch.displayName ?? currentStoredUser?.displayName,
              username: patch.username ?? currentStoredUser?.username,
              bio: patch.bio ?? currentStoredUser?.bio,
              avatarUrl: patch.avatarUrl ?? currentStoredUser?.avatarUrl,
              bannerUrl: patch.bannerUrl ?? currentStoredUser?.bannerUrl,
            },
          },
          updated_at: new Date().toISOString(),
        });
      }
    } catch (err) {
      console.warn("[Supabase] user_settings upsert warning:", err);
    }

    const baseUser = updatedAuthUser ? mapSupabaseUser(updatedAuthUser) : (currentStoredUser || {
      id: "user",
      username: "user",
      displayName: "Usuario",
      isPublic: true,
      showActivity: true,
      showHistory: true,
      showLikedTracks: true,
      participateLeaderboards: false,
    });

    const finalUser: PublicUser = {
      ...baseUser,
      ...(patch.displayName !== undefined ? { displayName: patch.displayName } : {}),
      ...(patch.username !== undefined ? { username: patch.username } : {}),
      ...(patch.bio !== undefined ? { bio: patch.bio } : {}),
      ...(patch.avatarUrl !== undefined ? { avatarUrl: patch.avatarUrl } : {}),
      ...(patch.bannerUrl !== undefined ? { bannerUrl: patch.bannerUrl } : {}),
    };

    if (session) {
      setAuthSession({ ...session, user: finalUser });
    }

    return finalUser;
  },

  async logout(): Promise<void> {
    // Remove realtime subscription before signing out so it doesn't
    // stay alive (or try to reconnect) with a stale / revoked session.
    try { await supabase.removeAllChannels(); } catch {}
    await supabase.auth.signOut();
    await clearAuthSession();
  },

  // ── Playlists ─────────────────────────────────────────────────────────────

  async listPlaylists(): Promise<{ items: ApiUserPlaylist[] }> {
    const pendingDeleted = offlineSyncQueue.getPendingDeletedPlaylistIds();
    const localItems = localLibrary
      .getPlaylists()
      .filter((p) => !pendingDeleted.has(p.id))
      .map((p) => ({
        id: p.id,
        title: p.title,
        description: p.description,
        isPublic: Boolean(p.isPublic),
        revision: 1,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
        ownerId: "local_user",
        owner: {
          id: "local_user",
          displayName: "Tú",
          username: "local",
        },
      }));

    try {
      await this.ensureSupabaseSession();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return { items: localItems };

      const { data, error } = await supabase
        .from("playlists")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error || !data) {
        return { items: localItems };
      }

      const remoteItems: ApiUserPlaylist[] = data
        .filter((row: any) => !pendingDeleted.has(row.id))
        .map((row: any) => ({
          id: row.id,
          title: row.title,
          description: row.description || undefined,
          isPublic: Boolean(row.is_public),
          revision: row.revision || 1,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
          ownerId: row.user_id,
          owner: {
            id: row.user_id,
            displayName: user.user_metadata?.displayName || "Usuario",
            username: user.user_metadata?.username || "user",
          },
        }));

      // Combinar sin duplicados por ID (remotos primero, locales pendientes después)
      const remoteIds = new Set(remoteItems.map((r) => r.id));
      const combined = [...remoteItems, ...localItems.filter((l) => !remoteIds.has(l.id))];
      return { items: combined };
    } catch {
      return { items: localItems };
    }
  },

  async getUserPlaylist(
    id: string,
  ): Promise<{ playlist: ApiUserPlaylist; items: ApiUserPlaylistItem[] }> {
    const isUuid = isValidUuid(id);
    const isLegacyLocalId = id.startsWith("pl_");

    // 1. Buscar en Supabase (UUID válido o share_code público, nunca pasar IDs legacy pl_ al campo UUID)
    if (!isLegacyLocalId) {
      try {
        await this.ensureSupabaseSession();
        let query = supabase.from("playlists").select("*");
        query = isUuid ? query.eq("id", id) : query.eq("share_code", id);
        const { data: row, error } = await query.maybeSingle();

        if (!error && row) {
          let ownerMeta = { id: row.user_id, displayName: "Usuario", username: "user" };
          try {
            const { data: profile } = await supabase
              .from("profiles")
              .select("display_name, username")
              .eq("id", row.user_id)
              .maybeSingle();
            if (profile) {
              ownerMeta = {
                id: row.user_id,
                displayName: profile.display_name || "Usuario",
                username: profile.username || "user",
              };
            }
          } catch {}

          const playlist: ApiUserPlaylist = {
            id: row.id,
            title: row.title,
            description: row.description || undefined,
            isPublic: Boolean(row.is_public),
            revision: row.revision || 1,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
            ownerId: row.user_id,
            owner: ownerMeta,
          };

          const { data: trackRows } = await supabase
            .from("playlist_tracks")
            .select("*")
            .eq("playlist_id", row.id)
            .order("position", { ascending: true });

          const items: ApiUserPlaylistItem[] = (trackRows || []).map((t: any) => ({
            id: t.id,
            track: compactTrackSnapshot(t.track_data, t.track_id),
            position: t.position,
            addedAt: t.added_at,
          }));

          return { playlist, items };
        }
      } catch {}
    }

    // 2. Buscar en almacenamiento local (IndexedDB + caché en memoria)
    const local = localLibrary.getPlaylist(id);
    if (local) {
      const localTracks = localLibrary.getPlaylistTracks(id);
      const playlist: ApiUserPlaylist = {
        id: local.id,
        title: local.title,
        description: local.description,
        isPublic: Boolean(local.isPublic),
        revision: 1,
        createdAt: local.createdAt,
        updatedAt: local.updatedAt,
        ownerId: "local_user",
        owner: { id: "local_user", displayName: "Tú", username: "local" },
      };
      const items: ApiUserPlaylistItem[] = localTracks.map((t) => ({
        id: t.id,
        track: t.trackData,
        position: t.position,
        addedAt: t.addedAt,
      }));
      return { playlist, items };
    }

    throw new Error("Playlist no encontrada");
  },

  async createPlaylist(input: {
    title: string;
    description?: string;
    isPublic?: boolean;
  }): Promise<ApiUserPlaylist> {
    const local = localLibrary.createPlaylist(input);
    const result: ApiUserPlaylist = {
      id: local.id,
      title: local.title,
      description: local.description,
      isPublic: Boolean(local.isPublic),
      revision: 1,
      createdAt: local.createdAt,
      updatedAt: local.updatedAt,
      ownerId: "local_user",
      owner: { id: "local_user", displayName: "Tú", username: "local" },
    };

    try {
      await this.ensureSupabaseSession();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return result;
      }

      const { data, error } = await supabase
        .from("playlists")
        .insert({
          id: local.id,
          user_id: user.id,
          title: local.title,
          description: local.description || null,
          is_public: Boolean(local.isPublic),
          revision: 1,
          created_at: local.createdAt,
          updated_at: local.updatedAt,
        })
        .select()
        .single();

      if (error) throw error;

      if (data) {
        result.ownerId = user.id;
        result.owner = {
          id: user.id,
          displayName: user.user_metadata?.displayName || "Usuario",
          username: user.user_metadata?.username || "user",
        };
      }
    } catch {
      offlineSyncQueue.enqueue("CREATE_PLAYLIST", {
        playlistId: local.id,
        title: local.title,
        description: local.description ?? null,
        isPublic: Boolean(local.isPublic),
        createdAt: local.createdAt,
        updatedAt: local.updatedAt,
      });
    }

    return result;
  },

  async updatePlaylist(
    id: string,
    input: { title?: string; description?: string | null; isPublic?: boolean },
  ): Promise<ApiUserPlaylist> {
    localLibrary.updatePlaylist(id, input);

    if (isValidUuid(id)) {
      try {
        await this.ensureSupabaseSession();
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
          if (input.title !== undefined) patch.title = input.title.trim();
          if (input.description !== undefined) patch.description = input.description?.trim() || null;
          if (input.isPublic !== undefined) patch.is_public = input.isPublic;

          const { error } = await supabase.from("playlists").update(patch).eq("id", id);
          if (error) throw error;
        }
      } catch {
        offlineSyncQueue.enqueue("UPDATE_PLAYLIST", {
          playlistId: id,
          title: input.title,
          description: input.description,
          isPublic: input.isPublic,
        });
      }
    }

    const updated = localLibrary.getPlaylist(id);
    return {
      id,
      title: updated?.title || input.title || "Playlist",
      description: updated?.description || undefined,
      isPublic: Boolean(updated?.isPublic),
      revision: 1,
      createdAt: updated?.createdAt || new Date().toISOString(),
      updatedAt: updated?.updatedAt || new Date().toISOString(),
    };
  },

  async deletePlaylist(id: string): Promise<void> {
    localLibrary.deletePlaylist(id);
    if (!isValidUuid(id)) return;

    try {
      await this.ensureSupabaseSession();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { error } = await supabase.from("playlists").delete().eq("id", id);
      if (error) throw error;
    } catch {
      offlineSyncQueue.enqueue("DELETE_PLAYLIST", { playlistId: id });
    }
  },

  async addPlaylistTrack(
    playlistId: string,
    trackId: string,
    snapshot?: any,
  ): Promise<ApiUserPlaylistItem> {
    const localItem = localLibrary.addPlaylistTrack(playlistId, trackId, snapshot);

    if (isValidUuid(playlistId)) {
      try {
        await this.ensureSupabaseSession();
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { error } = await supabase.from("playlist_tracks").insert({
            id: localItem.id,
            playlist_id: playlistId,
            track_id: trackId,
            track_data: localItem.trackData,
            position: localItem.position,
            added_at: localItem.addedAt,
          });
          if (error) throw error;
        }
      } catch {
        offlineSyncQueue.enqueue("ADD_PLAYLIST_TRACK", {
          playlistId,
          itemId: localItem.id,
          trackId,
          track: localItem.trackData,
          position: localItem.position,
          addedAt: localItem.addedAt,
        });
      }
    }

    return {
      id: localItem.id,
      track: localItem.trackData,
      position: localItem.position,
      addedAt: localItem.addedAt,
    };
  },

  async addPlaylistTrackSnapshots(
    playlistId: string,
    tracks: ApiTrackBase[],
  ): Promise<{ items: ApiUserPlaylistItem[]; added: number; rejected: number }> {
    const addedCount = localLibrary.addPlaylistTracksBatch(playlistId, tracks);
    const allLocal = localLibrary.getPlaylistTracks(playlistId);
    const newlyAdded = addedCount > 0 ? allLocal.slice(-addedCount) : [];

    if (isValidUuid(playlistId) && newlyAdded.length > 0) {
      try {
        await this.ensureSupabaseSession();
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const rows = newlyAdded.map((item) => ({
            id: item.id,
            playlist_id: playlistId,
            track_id: item.trackId,
            track_data: item.trackData,
            position: item.position,
            added_at: item.addedAt,
          }));
          const { error } = await supabase.from("playlist_tracks").insert(rows);
          if (error) throw error;
        }
      } catch {
        offlineSyncQueue.enqueue("ADD_PLAYLIST_TRACKS_BATCH", {
          playlistId,
          tracks: newlyAdded.map((item) => ({
            id: item.id,
            trackId: item.trackId,
            trackData: item.trackData,
            position: item.position,
            addedAt: item.addedAt,
          })),
        });
      }
    }

    const items: ApiUserPlaylistItem[] = allLocal.map((t) => ({
      id: t.id,
      track: t.trackData,
      position: t.position,
      addedAt: t.addedAt,
    }));

    return { items, added: addedCount, rejected: tracks.length - addedCount };
  },

  async removePlaylistTrack(playlistId: string, itemId: string): Promise<void> {
    localLibrary.removePlaylistTrack(playlistId, itemId);
    if (!isValidUuid(playlistId)) return;

    try {
      await this.ensureSupabaseSession();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const query = isValidUuid(itemId)
        ? supabase.from("playlist_tracks").delete().match({ playlist_id: playlistId, id: itemId })
        : supabase.from("playlist_tracks").delete().match({ playlist_id: playlistId, track_id: itemId });
      const { error } = await query;
      if (error) throw error;
    } catch {
      offlineSyncQueue.enqueue("REMOVE_PLAYLIST_TRACK", {
        playlistId,
        itemId,
      });
    }
  },

  // ── "Mis Me Gustas" (Likes) ────────────────────────────────────────────────

  async listLikedTracks(limit = 100, _cursor?: string): Promise<ApiLikedTracksPage> {
    const pendingUnlikes = offlineSyncQueue.getPendingUnlikeIds();
    const localLikes = localLibrary
      .getLikes()
      .filter((l) => !pendingUnlikes.has(l.trackId))
      .map((l) => ({
        track: {
          ...l.trackData,
          viewer: { liked: true },
        },
        likedAt: l.createdAt,
      }));

    try {
      await this.ensureSupabaseSession();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { items: localLikes.slice(0, limit), nextCursor: null };
      }

      const { data, error } = await supabase
        .from("likes")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(limit);

      if (error || !data) {
        return { items: localLikes.slice(0, limit), nextCursor: null };
      }

      const remoteItems = data
        .filter((row: any) => !pendingUnlikes.has(row.track_id))
        .map((row: any) => ({
          track: {
            ...compactTrackSnapshot(row.track_data, row.track_id),
            viewer: { liked: true },
          },
          likedAt: row.created_at,
        }));

      // Unir sin duplicados (remotos primero)
      const seen = new Set(remoteItems.map((r) => r.track.id));
      const combined = [...remoteItems, ...localLikes.filter((l) => !seen.has(l.track.id))];

      return { items: combined.slice(0, limit), nextCursor: null };
    } catch {
      return { items: localLikes.slice(0, limit), nextCursor: null };
    }
  },

  async likeTrack(id: string, snapshot?: any): Promise<void> {
    const trackData = compactTrackSnapshot(snapshot, id);
    localLibrary.likeTrack(id, trackData);

    try {
      await this.ensureSupabaseSession();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { error } = await supabase
          .from("likes")
          .upsert(
            {
              user_id: user.id,
              track_id: id,
              track_data: trackData,
              created_at: new Date().toISOString(),
            },
            { onConflict: "user_id,track_id" },
          );
        if (error) throw error;
      }
    } catch {
      offlineSyncQueue.enqueue("LIKE_TRACK", { trackId: id, track: trackData });
    }
  },

  async unlikeTrack(id: string): Promise<void> {
    localLibrary.unlikeTrack(id);

    try {
      await this.ensureSupabaseSession();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { error } = await supabase
          .from("likes")
          .delete()
          .match({ user_id: user.id, track_id: id });
        if (error) throw error;
      }
    } catch {
      offlineSyncQueue.enqueue("UNLIKE_TRACK", { trackId: id });
    }
  },
};

export async function syncPendingOfflineActions(): Promise<void> {
  try {
    await supabaseBackend.ensureSupabaseSession();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await offlineSyncQueue.processQueue(async (item) => {
      const p = item.payload;

      switch (item.type) {
        case "LIKE_TRACK": {
          if (!p.trackId) return true;
          const trackData = compactTrackSnapshot(p.track, p.trackId);
          const { error } = await supabase
            .from("likes")
            .upsert(
              {
                user_id: user.id,
                track_id: p.trackId,
                track_data: trackData,
                created_at: new Date().toISOString(),
              },
              { onConflict: "user_id,track_id" },
            );
          return !error;
        }
        case "UNLIKE_TRACK": {
          if (!p.trackId) return true;
          const { error } = await supabase
            .from("likes")
            .delete()
            .match({ user_id: user.id, track_id: p.trackId });
          return !error;
        }
        case "CREATE_PLAYLIST": {
          if (!p.playlistId || !isValidUuid(p.playlistId)) return true;
          const { error } = await supabase.from("playlists").upsert({
            id: p.playlistId,
            user_id: user.id,
            title: p.title || "Playlist",
            description: p.description || null,
            is_public: Boolean(p.isPublic),
            revision: 1,
            created_at: p.createdAt || new Date().toISOString(),
            updated_at: p.updatedAt || new Date().toISOString(),
          });
          return !error;
        }
        case "UPDATE_PLAYLIST": {
          if (!p.playlistId || !isValidUuid(p.playlistId)) return true;
          const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
          if (p.title !== undefined) patch.title = p.title.trim();
          if (p.description !== undefined) patch.description = p.description?.trim() || null;
          if (p.isPublic !== undefined) patch.is_public = p.isPublic;
          const { error } = await supabase.from("playlists").update(patch).eq("id", p.playlistId);
          return !error;
        }
        case "DELETE_PLAYLIST": {
          if (!p.playlistId || !isValidUuid(p.playlistId)) return true;
          const { error } = await supabase.from("playlists").delete().eq("id", p.playlistId);
          return !error;
        }
        case "ADD_PLAYLIST_TRACK": {
          if (!p.playlistId || !isValidUuid(p.playlistId) || !p.trackId) return true;
          const { error } = await supabase.from("playlist_tracks").upsert({
            id: p.itemId && isValidUuid(p.itemId) ? p.itemId : undefined,
            playlist_id: p.playlistId,
            track_id: p.trackId,
            track_data: compactTrackSnapshot(p.track, p.trackId),
            position: p.position ?? 0,
            added_at: p.addedAt || new Date().toISOString(),
          });
          return !error;
        }
        case "ADD_PLAYLIST_TRACKS_BATCH": {
          if (!p.playlistId || !isValidUuid(p.playlistId) || !Array.isArray(p.tracks) || p.tracks.length === 0) {
            return true;
          }
          const rows = p.tracks.map((t: any, idx: number) => ({
            ...(t.id && isValidUuid(t.id) ? { id: t.id } : {}),
            playlist_id: p.playlistId,
            track_id: t.trackId || t.id,
            track_data: compactTrackSnapshot(t.trackData || t, t.trackId || t.id),
            position: t.position ?? idx,
            added_at: t.addedAt || new Date().toISOString(),
          }));
          const { error } = await supabase.from("playlist_tracks").upsert(rows);
          return !error;
        }
        case "REMOVE_PLAYLIST_TRACK": {
          if (!p.playlistId || !isValidUuid(p.playlistId) || !p.itemId) return true;
          const query = isValidUuid(p.itemId)
            ? supabase.from("playlist_tracks").delete().match({ playlist_id: p.playlistId, id: p.itemId })
            : supabase.from("playlist_tracks").delete().match({ playlist_id: p.playlistId, track_id: p.itemId });
          const { error } = await query;
          return !error;
        }
        default:
          return true;
      }
    });
  } catch {}
}

if (typeof window !== "undefined" && import.meta.env?.MODE !== "test") {
  window.addEventListener("online", () => {
    void syncPendingOfflineActions();
  });

  // Reintentar acciones pendientes al arrancar si ya hay red y sesión
  setTimeout(() => {
    void syncPendingOfflineActions();
  }, 2000);
}

let libraryChangeTimer: ReturnType<typeof setTimeout> | null = null;
function emitDebouncedLibraryChange() {
  if (typeof window === "undefined") return;
  if (libraryChangeTimer) clearTimeout(libraryChangeTimer);
  libraryChangeTimer = setTimeout(() => {
    libraryChangeTimer = null;
    window.dispatchEvent(new Event("library:changed"));
  }, 350);
}

if (typeof window !== "undefined" && import.meta.env?.MODE !== "test") {
  supabase
    .channel("spoplayer-cloud-sync")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "playlists" },
      emitDebouncedLibraryChange,
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "playlist_tracks" },
      emitDebouncedLibraryChange,
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "likes" },
      emitDebouncedLibraryChange,
    )
    .subscribe();
}
