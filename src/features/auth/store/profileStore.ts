import type { PublicUser, UpdateProfileInput } from "@/shared/contracts";

const PROFILE_STORAGE_KEY = "spoplayer_user_profile_v2";

export function getStoredLocalProfile(): Partial<PublicUser> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<PublicUser>;
  } catch {
    return {};
  }
}

export function saveStoredLocalProfile(patch: UpdateProfileInput): void {
  if (typeof window === "undefined") return;
  try {
    const existing = getStoredLocalProfile();
    const updated: Partial<PublicUser> = {
      ...existing,
      ...(patch.displayName !== undefined ? { displayName: patch.displayName } : {}),
      ...(patch.username !== undefined ? { username: patch.username } : {}),
      ...(patch.bio !== undefined ? { bio: patch.bio } : {}),
      ...(patch.avatarUrl !== undefined ? { avatarUrl: patch.avatarUrl } : {}),
      ...(patch.bannerUrl !== undefined ? { bannerUrl: patch.bannerUrl } : {}),
    };
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event("profile:updated"));
  } catch (err) {
    console.error("[ProfileStore] Error saving local profile:", err);
  }
}
