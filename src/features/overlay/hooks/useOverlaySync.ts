import { useEffect, useMemo, useRef } from "react";
import { usePlayerState } from "@/features/player/hooks/usePlayerState";
import { playerEngine } from "@/features/player/engine/playerEngine";
import {
  useIsTrackLiked,
  useLikeTrack,
  useUnlikeTrack,
} from "@/features/library";
import { useLyricsStore } from "@/features/lyrics";
import { useCoverSrc } from "@/features/covers";
import { getAuthSession } from "@/shared/api";
import { useAuthStore } from "@/features/auth/store/authStore";
import { showToast } from "@/shared/ui/Toast";
import type {
  OverlayAction,
  OverlayStatePayload,
} from "../contracts";
import { useOverlaySettingsStore } from "../store/overlaySettingsStore";

export function useOverlaySync() {
  const authStatus = useAuthStore((s) => s.status);
  const isAuthenticated = authStatus === "authenticated" && Boolean(getAuthSession());
  const player = usePlayerState();
  const currentTrack = player.currentTrack;
  const effectiveCover = useCoverSrc(currentTrack?.coverUrl);
  const isLiked = useIsTrackLiked(currentTrack?.id);
  const likeMutation = useLikeTrack();
  const unlikeMutation = useUnlikeTrack();
  const isTogglingLikeRef = useRef(false);

  const syncedLines = useLyricsStore((s) => s.syncedLines);
  const braccatoLyrics = useLyricsStore((s) => s.braccatoLyrics);
  const currentLyricsTrackId = useLyricsStore((s) => s.currentLyricsTrackId);

  const normalizedLyrics = useMemo(() => {
    if (!currentTrack?.id || currentLyricsTrackId !== currentTrack.id) return [];
    if (syncedLines && syncedLines.length > 0) {
      return syncedLines.map((l) => ({
        timeMs: l.timeMs,
        text: l.text || (l.words ? l.words.map((w) => w.text).join("") : ""),
      }));
    }
    if (braccatoLyrics && braccatoLyrics.length > 0) {
      return braccatoLyrics.map((b) => ({
        timeMs: b.startTimeMs ?? 0,
        text: b.words || "",
      }));
    }
    return [];
  }, [currentTrack?.id, currentLyricsTrackId, syncedLines, braccatoLyrics]);

  let activeLyricLine: string | undefined;
  let nextLyricLine: string | undefined;
  if (normalizedLyrics.length > 0) {
    let activeIdx = -1;
    for (let i = 0; i < normalizedLyrics.length; i++) {
      if (normalizedLyrics[i].timeMs <= player.positionMs) {
        activeIdx = i;
      } else {
        break;
      }
    }
    if (activeIdx >= 0) {
      activeLyricLine = normalizedLyrics[activeIdx]?.text?.trim() || undefined;
      nextLyricLine = normalizedLyrics[activeIdx + 1]?.text?.trim() || undefined;
    } else if (normalizedLyrics[0]?.text) {
      nextLyricLine = normalizedLyrics[0].text.trim();
    }
  }

  // Sync auth status to Electron overlay manager
  useEffect(() => {
    window.spoplayerElectron?.setOverlayAuthenticated?.(isAuthenticated);
    if (!isAuthenticated) {
      window.spoplayerElectron?.closeOverlay?.();
    }
  }, [isAuthenticated]);

  // Sync settings on mount
  useEffect(() => {
    const s = useOverlaySettingsStore.getState();
    window.spoplayerElectron?.updateOverlaySettings?.({
      enabled: s.enabled,
      position: s.position,
      shortcut: s.shortcut,
      autoShowOnMinimize: s.autoShowOnMinimize,
      alwaysOnTop: s.alwaysOnTop,
    });
  }, []);

  // Hide overlay when user logs out or session is cleared
  useEffect(() => {
    const handleAuthChange = () => {
      const session = getAuthSession();
      const authed = Boolean(session);
      window.spoplayerElectron?.setOverlayAuthenticated?.(authed);
      if (!authed) {
        window.spoplayerElectron?.closeOverlay?.();
        window.spoplayerElectron?.sendOverlayAction?.({ type: "closeOverlay" });
      }
    };
    window.addEventListener("auth:changed", handleAuthChange);
    return () => {
      window.removeEventListener("auth:changed", handleAuthChange);
    };
  }, []);

  // Listen for actions from overlay
  useEffect(() => {
    if (!window.spoplayerElectron?.onOverlayAction) return;

    const cleanup = window.spoplayerElectron.onOverlayAction((action: OverlayAction) => {
      switch (action.type) {
        case "togglePlay":
          void playerEngine.togglePlayPause();
          break;
        case "play":
          void playerEngine.resume();
          break;
        case "pause":
          playerEngine.pause();
          break;
        case "next":
          void playerEngine.skipNext();
          break;
        case "prev":
          void playerEngine.skipPrevious();
          break;
        case "seek":
          if (typeof action.payload?.positionMs === "number") {
            playerEngine.seek(action.payload.positionMs);
          }
          break;
        case "like":
          if (currentTrack && !isTogglingLikeRef.current) {
            isTogglingLikeRef.current = true;
            const fromGlobal = Boolean(
              (action.payload as any)?.fromGlobalShortcut || (action as any).fromGlobalShortcut
            );
            const onSettled = () => {
              isTogglingLikeRef.current = false;
            };
            if (isLiked) {
              unlikeMutation.mutate(currentTrack.id, {
                onSuccess: () => {
                  if (fromGlobal) {
                    showToast(currentTrack.title || "Song", "info", {
                      description: "Removed from favorites",
                    });
                  }
                },
                onSettled,
              });
            } else {
              likeMutation.mutate(currentTrack.id, {
                onSuccess: () => {
                  if (fromGlobal) {
                    showToast(currentTrack.title || "Song", "checkmark", {
                      description: "Added to favorites",
                    });
                  }
                },
                onSettled,
              });
            }
          }
          break;
        case "volumeUp": {
          const current = player.volume;
          const next = Math.min(1, Math.round((current + 0.05) * 100) / 100);
          playerEngine.setVolume(next);
          break;
        }
        case "volumeDown": {
          const current = player.volume;
          const next = Math.max(0, Math.round((current - 0.05) * 100) / 100);
          playerEngine.setVolume(next);
          break;
        }
        case "setVolume": {
          if (typeof action.payload?.volume === "number") {
            const next = Math.min(1, Math.max(0, action.payload.volume));
            playerEngine.setVolume(next);
          }
          break;
        }
        case "focusMainWindow":
          break;
        case "openSettings":
          // Navigate to settings page instead of opening modal
          window.location.hash = "#/settings";
          break;
      }
    });

    return cleanup;
  }, [currentTrack, isLiked, likeMutation, unlikeMutation]);

  // Push updates to overlay
  useEffect(() => {
    if (!window.spoplayerElectron?.overlayUpdateState) return;
    if (!isAuthenticated) return;

    const artistName =
      (currentTrack?.artists && typeof currentTrack.artists === "string" ? currentTrack.artists : "") ||
      (Array.isArray(currentTrack?.artistList) && currentTrack.artistList.length > 0
        ? currentTrack.artistList
            .map((a) => (typeof a === "string" ? a : a?.name))
            .filter(Boolean)
            .join(", ")
        : "") ||
      "";

    const payload: OverlayStatePayload = {
      status: player.status,
      track: currentTrack
        ? {
            id: currentTrack.id,
            title: currentTrack.title,
            artist: artistName,
            album:
              typeof currentTrack.album === "string"
                ? currentTrack.album
                : currentTrack.album?.title,
            cover: effectiveCover || currentTrack.coverUrl,
            coverUrl: effectiveCover || currentTrack.coverUrl,
            durationMs: currentTrack.durationMs || player.durationMs,
          }
        : null,
      positionMs: player.positionMs,
      durationMs: player.durationMs,
      volume: player.volume,
      isLiked,
      lyricLine: activeLyricLine,
      nextLyricLine,
    };

    window.spoplayerElectron.overlayUpdateState(payload);
  }, [
    isAuthenticated,
    player.status,
    player.positionMs,
    player.durationMs,
    player.volume,
    currentTrack,
    effectiveCover,
    isLiked,
    activeLyricLine,
    nextLyricLine,
  ]);
}
