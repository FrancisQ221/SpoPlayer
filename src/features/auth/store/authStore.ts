import { supabase } from "@/shared/api";
import { create } from "zustand";
import { api, ApiError } from "@/shared/api";
import {
  clearAuthSession,
  getAuthSession,
  setAuthSession,
  refreshAuthSession,
  type AuthUser,
  type PublicUser,
  type UpdateProfileInput,
} from "@/shared/api";
import { playerEngine } from "@/features/player";
import { queryCache } from "@/shared/cache/queryCache";
import { getStoredLocalProfile, saveStoredLocalProfile } from "./profileStore";

export type AuthStatus = "initializing" | "authenticated" | "anonymous";
export type AuthState = {
  status: AuthStatus;
  user: AuthUser | null;
  initialize: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (
    email: string,
    password: string,
    username: string,
    displayName: string,
  ) => Promise<void>;
  updateProfile: (patch: UpdateProfileInput) => Promise<PublicUser>;
  logout: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set) => ({
  status: "initializing",
  user: null,
  initialize: async () => {
    const stored = getAuthSession();
    const localProfile = getStoredLocalProfile();

    if (!stored) {
      const localUser: PublicUser = {
        id: "local_user",
        displayName: localProfile.displayName || "Usuario Local",
        username: localProfile.username || "local",
        bio: localProfile.bio || null,
        avatarUrl: localProfile.avatarUrl || null,
        bannerUrl: localProfile.bannerUrl || null,
        isPublic: true,
        showActivity: true,
        showHistory: true,
        showLikedTracks: true,
        participateLeaderboards: false,
      };
      set({ status: "anonymous", user: localUser });
      return;
    }

    // Optimistically authenticate if stored user is present
    if (stored.user) {
      const mergedUser = { ...stored.user, ...localProfile };
      set({ status: "authenticated", user: mergedUser });
    }
    try {
      const getMePromise = api.getMe();
      const timeoutPromise = new Promise<null>((_, reject) =>
        setTimeout(() => reject(new Error("Auth initialize timeout")), 6000),
      );
      const user = await Promise.race([getMePromise, timeoutPromise]);
      const current = getAuthSession();
      const finalUser = user
        ? { ...user, ...localProfile }
        : current?.user
        ? { ...current.user, ...localProfile }
        : stored.user
        ? { ...stored.user, ...localProfile }
        : null;

      if (current && finalUser) {
        setAuthSession({ ...current, user: finalUser });
      }
      set({ status: "authenticated", user: finalUser });
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        // Attempt refresh before clearing session in case access token expired between sessions
        const current = getAuthSession();
        if (current?.refreshToken) {
          try {
            const refreshed = await refreshAuthSession();
            if (refreshed) {
              const retryUser = await api.getMe().catch(() => null);
              const active = getAuthSession();
              const refreshedUser = retryUser
                ? { ...retryUser, ...localProfile }
                : refreshed.user
                ? { ...refreshed.user, ...localProfile }
                : current.user;

              if (active && refreshedUser) {
                setAuthSession({ ...active, user: refreshedUser });
              }
              set({
                status: "authenticated",
                user: refreshedUser,
              });
              return;
            }
          } catch {
            // refresh failed
          }
        }
        const remaining = getAuthSession();
        if (remaining?.refreshToken) {
          set({
            status: "authenticated",
            user: remaining.user ? { ...remaining.user, ...localProfile } : null,
          });
          return;
        }
        setAuthSession(null);
        set({ status: "anonymous", user: null });
      } else {
        // If it's a network error, timeout, or transient 5xx, preserve authenticated state if we have a stored session
        if (stored.user || stored.accessToken) {
          set({
            status: "authenticated",
            user: stored.user ? { ...stored.user, ...localProfile } : null,
          });
        } else {
          setAuthSession(null);
          set({ status: "anonymous", user: null });
        }
      }
    }
  },
  login: async (email, password) => {
    const result = await api.login(email, password);
    const localProfile = getStoredLocalProfile();
    const mergedUser = { ...result.user, ...localProfile };
    set({ status: "authenticated", user: mergedUser });
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("library:changed"));
    }
  },
  register: async (email, password, username, displayName) => {
    const result = await api.register(email, password, username, displayName);
    set({ status: "authenticated", user: result.user });
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("library:changed"));
    }
  },
  updateProfile: async (patch) => {
    saveStoredLocalProfile(patch);

    let updatedFromBackend: PublicUser | null = null;
    try {
      updatedFromBackend = await api.updateProfile(patch);
    } catch (err) {
      console.warn("[Auth] Cloud update failed, using local fallback:", err);
    }

    const current = getAuthSession();
    const currentUser = useAuthStore.getState().user;
    const mergedUser: PublicUser = {
      ...(currentUser || {
        id: "local_user",
        username: "local",
        displayName: "Usuario",
        isPublic: true,
        showActivity: true,
        showHistory: true,
        showLikedTracks: true,
        participateLeaderboards: false,
      }),
      ...(updatedFromBackend || {}),
      ...patch,
    };

    if (current) {
      setAuthSession({ ...current, user: mergedUser });
    }
    set({ user: mergedUser });
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("profile:updated"));
      window.dispatchEvent(new Event("library:changed"));
    }
    return mergedUser;
  },
  logout: async () => {
    await clearPlayback();
    try {
      window.spoplayerElectron?.closeOverlay?.();
      window.spoplayerElectron?.sendOverlayAction?.({ type: "closeOverlay" });
    } catch {}
    if (typeof window !== "undefined" && window.location.hash.includes("/player")) {
      window.location.hash = "#/";
    }
    try { await supabase.auth.signOut(); } catch {}
    await clearAuthSession();
    queryCache.clear();
    set({ status: "anonymous", user: null });
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("library:changed"));
    }
  },
}));

const PLAYBACK_CLEAR_TIMEOUT_MS = 3_000;

async function clearPlayback(): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, PLAYBACK_CLEAR_TIMEOUT_MS);
  });
  try {
    await Promise.race([playerEngine.stopAndClear().catch(() => {}), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

useAuthStore.subscribe((state, previous) => {
  if (state.status === "anonymous" && previous.status !== "anonymous") {
    void clearPlayback();
  }
});

export function getAuthErrorCode(error: unknown): string {
  if (!(error instanceof ApiError)) return "server_unavailable";
  if (error.status === 0) return "server_unavailable";
  // 5xx and cloudflare 52x: the server is down, not the user's input or connection
  if (error.status >= 500) return "server_error";
  if (error.code === "INVALID_CREDENTIALS") return "invalid_credentials";
  if (error.code === "EMAIL_ALREADY_USED") return "email_already_used";
  if (error.code === "USERNAME_TAKEN") return "username_taken";
  if (error.code === "INVALID_USERNAME") return "invalid_username";
  if (error.code === "INVALID_INPUT") return "invalid_input";
  return "unknown_error";
}

export function authErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return "Unable to reach the server.";
  if (error.code === "INVALID_CREDENTIALS")
    return "Email or password is incorrect.";
  if (error.code === "EMAIL_ALREADY_USED")
    return "This email is already in use.";
  if (error.code === "USERNAME_TAKEN")
    return "This username is already taken. Please choose another.";
  if (error.code === "INVALID_USERNAME")
    return "Username must be 3-30 lowercase characters (a-z, 0-9, _).";
  // unknown api errors stay generic, never surface raw bodies
  return "Something went wrong. Please try again.";
}


if (typeof window !== "undefined") {
  supabase.auth.onAuthStateChange(async (event, session) => {
    if (event === "SIGNED_IN" && session?.user) {
      try {
        const user = await api.getMe();
        useAuthStore.setState({ status: "authenticated", user });
        window.dispatchEvent(new Event("library:changed"));
      } catch {}
    } else if (event === "SIGNED_OUT") {
      useAuthStore.setState({ status: "anonymous", user: null });
      window.dispatchEvent(new Event("library:changed"));
    }
  });
}
