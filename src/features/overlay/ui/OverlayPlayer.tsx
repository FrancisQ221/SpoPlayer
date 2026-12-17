import { useEffect, useState, useRef, useCallback } from "react";
import { useTranslation } from "@/languages";
import { motion } from "framer-motion";
import {
  SkipNext,
  SkipPrevious,
  AltArrowDown,
} from "@solar-icons/react";
import { HeartFill, HeartLine } from "@mingcute/react";
import {
  PlayerMorphIcon,
  ICON_PLAY,
  ICON_PAUSE,
} from "@/features/player/ui/morphPlayerIcons";
import CoverImage from "@/features/covers/ui/CoverImage";
import { ScrollableText } from "@/shared/ui/ScrollableText";
import { useDisableButtonFocus } from "@/features/navigation/hooks/useDisableButtonFocus";
import { getAuthSession } from "@/shared/api/auth-session";
import type { OverlayAction, OverlayStatePayload } from "../contracts";
import {
  useCustomizationStore,
  useEffectiveLayoutId,
  resolveLyricsFontCss,
  loadPersistedWallpaper,
  DEFAULT_GLASS_CONFIG,
} from "@/features/settings/store/customizationStore";
import { useShortcutsStore } from "@/features/shortcuts/store/shortcutsStore";
import { matchesShortcut } from "@/features/shortcuts/utils/shortcutMatching";
import { findWallpaperTheme } from "@/features/settings/data/wallpaperThemes";
import {
  applyFullAppTheme,
  applyDynamicPalette,
  extractPaletteFromImage,
} from "@/features/settings/lib/extractPalette";

const OVERLAY_CARD_TRANSITION = {
  duration: 0.16,
  ease: [0.16, 1, 0.3, 1],
} as const;

function formatTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function OverlayPlayer() {
  useDisableButtonFocus();
  const { t } = useTranslation();

  const [state, setState] = useState<OverlayStatePayload>({
    status: "idle",
    track: null,
    positionMs: 0,
    durationMs: 0,
    volume: 1,
    isLiked: false,
  });

  const [isExpanded, setIsExpanded] = useState(false);
  const [isInfoHovered, setIsInfoHovered] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [showLyrics, setShowLyrics] = useState<boolean>(() => {
    try {
      return localStorage.getItem("spoplayer-overlay-lyrics") !== "false";
    } catch {
      return true;
    }
  });

  const toggleShowLyrics = useCallback(() => {
    setShowLyrics((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("spoplayer-overlay-lyrics", String(next));
      } catch {}
      return next;
    });
  }, []);

  const anchorPosRef = useRef(state.positionMs);
  const anchorTimeRef = useRef(performance.now());
  const [interpolatedPosMs, setInterpolatedPosMs] = useState(state.positionMs);
  const lastTrackIdRef = useRef<string | null>(null);

  // Live scrubbing state for expanded timeline
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [scrubPositionMs, setScrubPositionMs] = useState<number | null>(null);

  const toggleExpanded = useCallback(() => {
    setIsExpanded((prev) => {
      const next = !prev;
      window.spoplayerElectron?.setOverlayExpanded?.(next);
      return next;
    });
  }, []);

  const handleCardClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest("[data-no-toggle]") || target?.closest("button") || target?.closest("input")) {
      return;
    }
    toggleExpanded();
  };

  useEffect(() => {
    if (!getAuthSession()) {
      window.spoplayerElectron?.closeOverlay?.();
      return;
    }

    window.spoplayerElectron?.getOverlayInitialState?.().then((initial) => {
      if (initial) {
        anchorPosRef.current = initial.positionMs;
        anchorTimeRef.current = performance.now();
        setInterpolatedPosMs(initial.positionMs);
        setState(initial);
      }
    });

    if (window.spoplayerElectron?.onOverlayState) {
      const cleanupState = window.spoplayerElectron.onOverlayState((newState) => {
        setState(newState);
      });
      return cleanupState;
    }
  }, []);

  useEffect(() => {
    const signal = setTimeout(() => window.spoplayerElectron?.overlayReady?.(), 0);
    return () => clearTimeout(signal);
  }, []);

  useEffect(() => {
    if (!window.spoplayerElectron?.onOverlayVisibility) return;
    const cleanupVisibility = window.spoplayerElectron.onOverlayVisibility((visible) => {
      setIsVisible(visible);
      if (!visible) {
        setIsExpanded(false);
      }
    });
    return cleanupVisibility;
  }, []);

  const sendAction = useCallback((action: OverlayAction) => {
    window.spoplayerElectron?.sendOverlayAction?.(action);
  }, []);

  const isPlaying = state.status === "playing";
  const durationMs = Math.max(1, state.durationMs || state.track?.durationMs || 1);
  const [neoCrtCollapse, setNeoCrtCollapse] = useState(false);
  const prevPlayingRef = useRef(isPlaying);

  useEffect(() => {
    if (state.track?.id !== lastTrackIdRef.current) {
      lastTrackIdRef.current = state.track?.id ?? null;
      setInterpolatedPosMs(state.positionMs);
      anchorPosRef.current = state.positionMs;
      anchorTimeRef.current = performance.now();
      return;
    }

    if (state.status === "paused") {
      const pos = state.positionMs > 0 ? state.positionMs : interpolatedPosMs;
      setInterpolatedPosMs(pos);
      anchorPosRef.current = pos;
      anchorTimeRef.current = performance.now();
      return;
    }

    if (state.positionMs > 0 || interpolatedPosMs === 0) {
      setInterpolatedPosMs(state.positionMs);
      anchorPosRef.current = state.positionMs;
      anchorTimeRef.current = performance.now();
    }
  }, [state.positionMs, state.status, state.track?.id]);

  useEffect(() => {
    if (!isPlaying || isScrubbing) return;
    let animId: number;

    const step = () => {
      if (document.hidden) {
        animId = requestAnimationFrame(step);
        return;
      }
      const elapsed = performance.now() - anchorTimeRef.current;
      const current = Math.min(durationMs, anchorPosRef.current + elapsed);
      setInterpolatedPosMs(current);
      animId = requestAnimationFrame(step);
    };
    animId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(animId);
      const elapsed = performance.now() - anchorTimeRef.current;
      anchorPosRef.current = Math.min(durationMs, anchorPosRef.current + elapsed);
      anchorTimeRef.current = performance.now();
    };
  }, [isPlaying, isScrubbing, durationMs]);

  const currentPosMs = scrubPositionMs !== null ? scrubPositionMs : interpolatedPosMs;
  const progressRatio = Math.min(1, Math.max(0, currentPosMs / durationMs));

  // Timeline Scrubber interaction (drag & seek)
  const calcScrubTime = (clientX: number, rect: DOMRect) => {
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    return Math.round(ratio * durationMs);
  };

  const handleScrubberPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const targetMs = calcScrubTime(e.clientX, rect);
    setIsScrubbing(true);
    setScrubPositionMs(targetMs);
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {}
  };

  const handleScrubberPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isScrubbing) return;
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const targetMs = calcScrubTime(e.clientX, rect);
    setScrubPositionMs(targetMs);
  };

  const handleScrubberPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isScrubbing) return;
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const targetMs = calcScrubTime(e.clientX, rect);
    setIsScrubbing(false);
    setScrubPositionMs(null);
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
    setInterpolatedPosMs(targetMs);
    anchorPosRef.current = targetMs;
    anchorTimeRef.current = performance.now();
    sendAction({ type: "seek", payload: { positionMs: targetMs } });
  };

  const backgroundImage = useCustomizationStore((s) => s.backgroundImage);
  const dynamicAccent = useCustomizationStore((s) => s.dynamicAccent);
  const wallpaperAccentColor = useCustomizationStore((s) => s.wallpaperAccentColor);
  const lyricsFont = useCustomizationStore((s) => s.lyricsFont);
  const lyricsSize = useCustomizationStore((s) => s.lyricsSize);
  const lowPowerVisuals = useCustomizationStore((s) => s.lowPowerVisuals);
  const themeId = useEffectiveLayoutId();
  const lyricsFontCss = resolveLyricsFontCss(lyricsFont, themeId);
  const overlayLyricSizeClass =
    lyricsSize === "compact"
      ? "text-[10px]"
      : lyricsSize === "large"
        ? "text-[12.5px]"
        : "text-[11px]";
  const backgroundBlur = useCustomizationStore((s) => s.backgroundBlur);
  const backgroundDim = useCustomizationStore((s) => s.backgroundDim);
  const contentViewConfig = useCustomizationStore((s) => s.contentView);
  const miniplayerConfig = useCustomizationStore((s) => s.miniplayer);
  const hasCustomBg = Boolean(backgroundImage);

  const activeBlockConfig =
    (miniplayerConfig && (miniplayerConfig.opacity < 100 || miniplayerConfig.blur > 0 || miniplayerConfig.dim > 0))
      ? miniplayerConfig
      : (contentViewConfig && (contentViewConfig.opacity < 100 || contentViewConfig.blur > 0 || contentViewConfig.dim > 0))
        ? contentViewConfig
        : DEFAULT_GLASS_CONFIG;

  const alpha = Math.min(0.94, (activeBlockConfig?.opacity ?? 75) / 100);
  const dimAlpha = (activeBlockConfig?.dim ?? 15) / 100;
  const blurPx = activeBlockConfig?.blur ?? 24;

  const tintBackground = dimAlpha > 0
    ? `linear-gradient(rgba(0, 0, 0, ${dimAlpha}), rgba(0, 0, 0, ${dimAlpha})), rgba(12, 12, 14, ${alpha})`
    : `rgba(12, 12, 14, ${alpha})`;

  useEffect(() => {
    void loadPersistedWallpaper().then((img) => {
      if (img) {
        useCustomizationStore.setState({ backgroundImage: img });
      }
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (dynamicAccent && backgroundImage) {
      const knownTheme = findWallpaperTheme(backgroundImage);
      if (knownTheme) {
        applyFullAppTheme(knownTheme.theme);
      } else {
        void extractPaletteFromImage(backgroundImage).then((palette) => {
          if (!cancelled) applyDynamicPalette(palette);
        });
      }
    } else {
      applyFullAppTheme(null);
    }
    return () => {
      cancelled = true;
    };
  }, [dynamicAccent, backgroundImage]);

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;

      const { miniplayer } = useShortcutsStore.getState();

      if (matchesShortcut(e, miniplayer.volumeUp)) {
        e.preventDefault();
        sendAction({ type: "volumeUp" });
        return;
      }

      if (matchesShortcut(e, miniplayer.volumeDown)) {
        e.preventDefault();
        sendAction({ type: "volumeDown" });
        return;
      }

      if (matchesShortcut(e, miniplayer.focusMainWindow)) {
        e.preventDefault();
        sendAction({ type: "focusMainWindow" });
        return;
      }

      if (matchesShortcut(e, miniplayer.playPause)) {
        e.preventDefault();
        sendAction({ type: "togglePlay" });
        return;
      }

      if (matchesShortcut(e, miniplayer.seekBackward)) {
        e.preventDefault();
        sendAction({ type: "seek", payload: { positionMs: Math.max(0, currentPosMs - 5000) } });
        return;
      }

      if (matchesShortcut(e, miniplayer.seekForward)) {
        e.preventDefault();
        sendAction({ type: "seek", payload: { positionMs: Math.min(durationMs, currentPosMs + 5000) } });
        return;
      }

      if (matchesShortcut(e, miniplayer.likeTrack)) {
        e.preventDefault();
        sendAction({ type: "like" });
        return;
      }

      if (matchesShortcut(e, miniplayer.prevTrack)) {
        e.preventDefault();
        sendAction({ type: "prev" });
        return;
      }

      if (matchesShortcut(e, miniplayer.nextTrack)) {
        e.preventDefault();
        sendAction({ type: "next" });
        return;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentPosMs, durationMs, sendAction, state.volume]);

  const trackCover = state.track?.coverUrl || state.track?.cover || "";
  const activeBgSrc = trackCover || (hasCustomBg ? backgroundImage : "") || "";
  const effectiveBlur = trackCover
    ? (isExpanded ? Math.min(8, Math.round((activeBlockConfig?.blur ?? 0) * 0.25)) : Math.max(8, Math.round((activeBlockConfig?.blur ?? 16) * 0.5)))
    : backgroundBlur;
  const userDimOverlay = Math.min(0.65, dimAlpha * 0.65);

  const isNocturne = themeId === "nocturne-vinyl";
  const isCosmos = themeId === "cosmos";
  const isNebula = themeId === "nebula";
  const isInitialD = themeId === "initial-d";
  const isNeoTokyo = themeId === "neo-tokyo";

  useEffect(() => {
    if (isNeoTokyo && prevPlayingRef.current && !isPlaying) {
      setNeoCrtCollapse(true);
      const timer = window.setTimeout(() => setNeoCrtCollapse(false), 460);
      prevPlayingRef.current = isPlaying;
      return () => window.clearTimeout(timer);
    }
    prevPlayingRef.current = isPlaying;
  }, [isNeoTokyo, isPlaying]);

  const gears = ["1ST", "2ND", "3RD", "4TH", "5TH", "6TH"];
  const currentGear = isPlaying ? gears[Math.min(5, Math.floor(progressRatio * 6))] : "N";

  const overlayContainerThemeClass = isInitialD
    ? `${isExpanded ? "h-[168px] rounded-[8px] px-4 py-3" : "h-[48px] rounded-[8px] px-2.5 py-1.5"} initiald-carbon-card border-white/30 shadow-[0_12px_28px_rgba(0,0,0,0.8),3px_3px_0_rgba(239,68,68,0.55)]`
    : isNeoTokyo
      ? `${isExpanded ? "h-[168px] rounded-[14px] px-4 py-3" : "h-[48px] rounded-[12px] px-2.5 py-1.5"} border-[#ff71ce]/45 shadow-[0_12px_32px_rgba(0,0,0,0.85),0_0_20px_rgba(255,113,206,0.28),0_0_28px_rgba(1,205,254,0.2)] ${neoCrtCollapse ? "neotokyo-crt-collapse" : ""}`
      : isCosmos
        ? `${isExpanded ? "h-[168px] rounded-[22px] px-4 py-3" : "h-[48px] rounded-full px-2.5 py-1.5"} border-cyan-400/40 shadow-[0_12px_32px_rgba(4,12,34,0.85),0_0_22px_rgba(56,189,248,0.28)]`
        : isNebula
          ? `${isExpanded ? "h-[168px] rounded-[26px] px-4 py-3" : "h-[48px] rounded-full px-2.5 py-1.5"} border-purple-400/45 shadow-[0_12px_32px_rgba(10,6,24,0.85),0_0_24px_rgba(168,85,247,0.3)] hover:border-cyan-300/60`
          : isNocturne
            ? `${isExpanded ? "h-[168px] rounded-[18px] px-4 py-3" : "h-[48px] rounded-full px-2.5 py-1.5"} border-[#d4a373]/40 shadow-[0_12px_32px_rgba(10,5,2,0.85),0_0_18px_rgba(249,115,22,0.22)]`
            : `${isExpanded ? "h-[168px] rounded-[18px] px-4 py-3" : "h-[48px] rounded-full px-2.5 py-1.5"} border-[var(--accent-primary,#00f59b)]/40 shadow-[0_12px_32px_rgba(6,12,10,0.85),0_0_18px_var(--theme-glow-sm,rgba(0,245,155,0.22))]`;

  const waveformFill = isNocturne
    ? "#fb923c"
    : isCosmos
      ? "#38bdf8"
      : isNebula
        ? "#c084fc"
        : isInitialD
          ? "#ef4444"
          : isNeoTokyo
            ? "#ff71ce"
            : wallpaperAccentColor || "#00f59b";

  return (
    <div
      data-low-power={lowPowerVisuals ? "true" : undefined}
      className="flex h-full w-full select-none flex-col justify-start bg-transparent antialiased overflow-hidden font-sans m-0 border-0"
      onClick={handleCardClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          const target = e.target as HTMLElement | null;
          if (target?.closest("button") || target?.closest("input")) return;
          e.preventDefault();
          toggleExpanded();
        }
      }}
      tabIndex={0}
      role="region"
      aria-label={isExpanded ? "Mini reproductor flotante expandido" : "Mini reproductor flotante"}
      title={isExpanded ? "Clic para contraer" : "Clic para expandir"}
      style={{ cursor: "pointer" }}
    >
      {/* ── Main Overlay Card ── */}
      <motion.div
        transition={OVERLAY_CARD_TRANSITION}
        className={`relative flex w-full shrink-0 flex-col overflow-hidden bg-[#101014] border transition-colors ${overlayContainerThemeClass}`}
        style={{
          willChange: "transform, opacity",
          transformOrigin: "center center",
          opacity: isVisible ? 1 : 0,
        }}
      >
        {/* Full-bleed Track Artwork Background (or Wallpaper fallback) */}
        {activeBgSrc ? (
          <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
            <img
              key={activeBgSrc}
              src={activeBgSrc}
              alt=""
              draggable={false}
              className="h-full w-full object-cover select-none transition-all duration-500"
              style={{
                filter: effectiveBlur > 0 ? `blur(${effectiveBlur}px)` : undefined,
                transform: effectiveBlur > 0 ? "scale(1.14)" : "scale(1.02)",
              }}
            />
            {/* Cinematic gradient scrim for crisp white typography & controls */}
            <div
              className="absolute inset-0"
              style={{
                background: isExpanded
                  ? "linear-gradient(110deg, rgba(0,0,0,0.68) 0%, rgba(0,0,0,0.28) 52%, rgba(0,0,0,0.62) 100%), linear-gradient(180deg, rgba(0,0,0,0.32) 0%, rgba(0,0,0,0.12) 45%, rgba(0,0,0,0.72) 100%)"
                  : "linear-gradient(90deg, rgba(0,0,0,0.68) 0%, rgba(0,0,0,0.45) 55%, rgba(0,0,0,0.72) 100%)",
              }}
            />
            {userDimOverlay > 0 && (
              <div className="absolute inset-0 bg-black" style={{ opacity: userDimOverlay }} />
            )}

            {/* Theme-specific Ambient Layer inside Overlay */}
            {isExpanded && isNocturne && (
              <div className="vinyl-grain-overlay opacity-40" />
            )}
            {isExpanded && isCosmos && (
              <>
                <div className="cosmos-scanline opacity-60" />
                {[
                  { top: "18%", left: "22%", s: 1.5, d: "3s" },
                  { top: "30%", left: "78%", s: 2, d: "4.2s" },
                  { top: "65%", left: "60%", s: 1, d: "2.8s" },
                ].map((st, idx) => (
                  <div
                    key={idx}
                    className="cosmos-star"
                    style={{ top: st.top, left: st.left, width: st.s, height: st.s, "--duration": st.d, "--delay": "0s" } as React.CSSProperties}
                  />
                ))}
              </>
            )}
            {isExpanded && isNebula && (
              <>
                <div className="absolute -top-6 -right-6 w-28 h-24 nebula-prism-edge pointer-events-none" />
                {[
                  { left: "20%", bottom: "12%", dur: "4.5s", delay: "0s", bg: "rgba(168,85,247,0.7)" },
                  { left: "58%", bottom: "8%", dur: "5.2s", delay: "1.2s", bg: "rgba(34,211,238,0.7)" },
                  { left: "82%", bottom: "16%", dur: "4.8s", delay: "0.6s", bg: "rgba(236,72,153,0.65)" },
                ].map((m, idx) => (
                  <div
                    key={idx}
                    className="nebula-mote"
                    style={{ left: m.left, bottom: m.bottom, width: 3, height: 3, background: m.bg, boxShadow: `0 0 6px ${m.bg}`, "--dur": m.dur, "--delay": m.delay, "--drift": "10px" } as React.CSSProperties}
                  />
                ))}
              </>
            )}
            {isExpanded && isInitialD && isPlaying && (
              <>
                <div className="initiald-speedlines absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-white/15 to-transparent" />
                <div className="initiald-speedlines absolute inset-y-0 right-0 w-4 bg-gradient-to-l from-white/15 to-transparent" />
              </>
            )}
            {isExpanded && isNeoTokyo && (
              <>
                <div className="initiald-scanlines opacity-35" />
                <div className="neotokyo-rain-line" style={{ left: "16%", height: "45%", top: "5%", "--dur": "2.8s", "--delay": "0s" } as React.CSSProperties} />
                <div className="neotokyo-rain-line" style={{ left: "74%", height: "40%", top: "10%", "--dur": "3.4s", "--delay": "0.9s" } as React.CSSProperties} />
              </>
            )}
          </div>
        ) : (
          <div
            className="absolute inset-0 pointer-events-none z-0"
            style={{ background: tintBackground }}
          />
        )}

        {/* ================= COMPACT STATE (SMALL OVERLAY) ================= */}
        {!isExpanded && (
          <div className="relative z-[2] flex h-full w-full items-center justify-between gap-2.5">
            {/* Left: Artwork tailored to theme */}
            <div
              className={`relative h-[36px] w-[36px] shrink-0 overflow-hidden bg-black/40 shadow-md border ${
                isInitialD
                  ? "rounded-[4px] border-white/40"
                  : isNeoTokyo
                    ? "rounded-lg border-[#ff71ce]/60"
                    : "rounded-full border-white/25"
              }`}
              style={
                isNocturne && isPlaying
                  ? { animation: "spin 10s linear infinite" }
                  : undefined
              }
            >
              {isCosmos && (
                <svg viewBox="0 0 36 36" className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none z-20">
                  <circle
                    cx="18"
                    cy="18"
                    r="16.5"
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="2"
                    strokeDasharray={`${Math.round(progressRatio * 104)} 104`}
                  />
                </svg>
              )}
              {trackCover ? (
                <CoverImage
                  key={trackCover}
                  src={trackCover}
                  alt={state.track?.title || "Artwork"}
                  fill
                  sizes="36px"
                  priority
                  unoptimized
                  draggable={false}
                  className={`${isInitialD ? "rounded-[4px]" : isNeoTokyo ? "rounded-lg" : "rounded-full"} object-cover pointer-events-none select-none`}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[12px] text-white/40 select-none">
                  ♪
                </div>
              )}
              {isNocturne && (
                <div className="absolute inset-0 m-auto w-2.5 h-2.5 rounded-full bg-orange-400 border border-[#0e0c0a] pointer-events-none z-10" />
              )}
              {isPlaying && !isNocturne && (
                <div className="absolute inset-0 bg-black/45 backdrop-blur-[0.5px] flex items-end justify-center gap-[2px] pb-[6px] pointer-events-none">
                  <span className="spoplayer-eq-bar" />
                  <span className="spoplayer-eq-bar" />
                  <span className="spoplayer-eq-bar" />
                </div>
              )}
            </div>

            {/* Middle: Short Title & Artist */}
            <div
              className="flex min-w-0 flex-1 flex-col justify-center overflow-hidden pr-1 drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]"
              onMouseEnter={() => setIsInfoHovered(true)}
              onMouseLeave={() => setIsInfoHovered(false)}
            >
              <ScrollableText
                text={state.track?.title || t("player.nothing_playing")}
                isParentHovered={isInfoHovered}
                className={`text-[13px] font-bold leading-[16px] text-white tracking-tight truncate ${
                  isNocturne ? "font-serif" : isInitialD ? "uppercase italic" : ""
                }`}
                style={{ fontFamily: isNocturne ? "Georgia, serif" : "var(--font-inter), sans-serif" }}
              />
              <ScrollableText
                text={
                  showLyrics && state.lyricLine
                    ? `♪ ${state.lyricLine}`
                    : state.track?.artist || t("player.choose_track")
                }
                isParentHovered={isInfoHovered}
                className={`mt-[1.5px] ${overlayLyricSizeClass} font-medium leading-[13px] truncate ${
                  showLyrics && state.lyricLine
                    ? isNocturne
                      ? "text-[#fed7aa] font-serif italic"
                      : isCosmos
                        ? "text-cyan-300 font-semibold"
                        : isNebula
                          ? "text-purple-200 font-semibold"
                          : isInitialD
                            ? "text-white font-bold italic"
                            : isNeoTokyo
                              ? "text-[#ff71ce] font-semibold"
                              : "text-[var(--accent-primary,#00f59b)] font-semibold"
                    : isInitialD
                      ? "text-[#4ade80] font-mono"
                      : isNeoTokyo
                        ? "text-[#01cdfe]"
                        : "text-white/80"
                }`}
                style={{
                  fontFamily:
                    showLyrics && state.lyricLine
                      ? lyricsFontCss
                      : isInitialD
                        ? "monospace"
                        : "var(--font-inter), sans-serif",
                }}
              />
            </div>

            {/* Right: Controls Only (Previous, Play/Pause, Next) */}
            <div
              data-no-toggle="true"
              className="flex items-center gap-[4px] shrink-0"
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
            >
              {isNeoTokyo && (
                <span className="hidden sm:inline-block neotokyo-neon-sign-active text-[8px] font-mono text-[#ff71ce] mr-1">
                  再生中
                </span>
              )}
              <button
                type="button"
                tabIndex={-1}
                data-no-toggle="true"
                onClick={(e) => {
                  e.stopPropagation();
                  sendAction({ type: "prev" });
                }}
                className={`flex h-[28px] w-[28px] items-center justify-center border-0 bg-transparent text-white/85 hover:text-white hover:bg-white/15 active:scale-90 transition-all outline-none cursor-pointer ${
                  isInitialD ? "rounded-[4px]" : "rounded-full"
                }`}
                aria-label="Previous"
                title="Anterior"
              >
                <SkipPrevious size={17} weight="Bold" />
              </button>

              <button
                type="button"
                tabIndex={-1}
                data-no-toggle="true"
                onClick={(e) => {
                  e.stopPropagation();
                  sendAction({ type: "togglePlay" });
                }}
                className={`inline-flex h-[32px] w-[32px] items-center justify-center hover:scale-105 active:scale-95 transition-all cursor-pointer ${
                  isInitialD
                    ? "rounded-[4px] bg-white text-[#101014] border border-red-500 shadow-[2px_2px_0_#ef4444]"
                    : isNocturne
                      ? "rounded-lg bg-gradient-to-b from-[#33271f] to-[#1a130e] text-[#fed7aa] border-t border-white/25 border-b border-black/80 shadow-md"
                      : isNeoTokyo
                        ? "rounded-lg bg-[#ff71ce] text-[#100a14] border border-[#01cdfe]/60 shadow-[0_0_12px_rgba(255,113,206,0.7)]"
                        : isCosmos
                          ? "rounded-full bg-cyan-400 text-[#061022] shadow-[0_0_14px_rgba(56,189,248,0.65)] border-none"
                          : "rounded-full bg-white text-[#101014] shadow-[0_2px_12px_rgba(0,0,0,0.45)] border-none"
                }`}
                aria-label={isPlaying ? "Pause" : "Play"}
                title={isPlaying ? "Pausar" : "Reproducir"}
              >
                <span
                  className={`flex items-center justify-center transition-transform ${
                    isPlaying ? "" : "translate-x-[0.5px]"
                  }`}
                >
                  <PlayerMorphIcon
                    icon={isPlaying ? ICON_PAUSE : ICON_PLAY}
                    size={16}
                  />
                </span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                data-no-toggle="true"
                onClick={(e) => {
                  e.stopPropagation();
                  sendAction({ type: "next" });
                }}
                className={`flex h-[28px] w-[28px] items-center justify-center border-0 bg-transparent text-white/85 hover:text-white hover:bg-white/15 active:scale-90 transition-all outline-none cursor-pointer ${
                  isInitialD ? "rounded-[4px]" : "rounded-full"
                }`}
                aria-label="Next"
                title="Siguiente"
              >
                <SkipNext size={17} weight="Bold" />
              </button>
            </div>
          </div>
        )}

        {/* ================= EXPANDED STATE (METROLIST-INSPIRED FULL ARTWORK CARD) ================= */}
        {isExpanded && (
          <div className="relative z-[2] flex h-full w-full flex-col justify-between">
            {/* Top Bar: App Badge & Collapse Pill */}
            <div className="flex items-center justify-between w-full">
              <button
                type="button"
                tabIndex={-1}
                data-no-toggle="true"
                onClick={(e) => {
                  e.stopPropagation();
                  sendAction({ type: "focusMainWindow" });
                }}
                className="flex items-center gap-1.5 bg-transparent border-0 p-0 text-white/95 hover:text-white cursor-pointer drop-shadow-[0_1px_4px_rgba(0,0,0,0.75)]"
                title="Abrir SpoPlayer"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z" />
                </svg>
                <span className="text-[12px] font-semibold tracking-tight">SpoPlayer</span>
                <span className={`px-1.5 py-0.2 rounded text-[8px] font-mono uppercase bg-white/15 text-white/90 ${
                  isNeoTokyo ? "neotokyo-neon-sign-active text-[#ff71ce]" : ""
                }`}>
                  {isNocturne
                    ? "TUBE ON · 33⅓"
                    : isCosmos
                      ? "ORBIT HUD"
                      : isNebula
                        ? "AURORA"
                        : isInitialD
                          ? `${currentGear} GEAR`
                          : "ネオ東京 // 再生中"}
                </span>
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  tabIndex={-1}
                  data-no-toggle="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleShowLyrics();
                  }}
                  className={`flex items-center gap-1 px-2 py-1 rounded-full border text-[10px] font-bold transition-all cursor-pointer active:scale-95 ${
                    showLyrics
                      ? "bg-white/25 border-white/35 text-white shadow-sm"
                      : "bg-white/10 hover:bg-white/20 border-white/15 text-white/60"
                  }`}
                  aria-label="Alternar letra flotante"
                  title={showLyrics ? "Ocultar letra en overlay" : "Mostrar letra en overlay"}
                >
                  <span>Aa</span>
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  data-no-toggle="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleExpanded();
                  }}
                  className="flex items-center gap-1 px-3 py-1 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/15 text-[11px] font-semibold text-white transition-all cursor-pointer active:scale-95"
                  aria-label="Contraer"
                  title="Contraer overlay"
                >
                  <span>Contraer</span>
                  <AltArrowDown size={13} weight="Outline" />
                </button>
              </div>
            </div>

            {/* Middle: Title & Artist + Live Floating Lyric Strip + Nocturne Mini Turntable */}
            <div className="flex items-center justify-between gap-2.5 min-w-0">
              <div
                className="flex min-w-0 flex-1 flex-col justify-center overflow-hidden pr-1 drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]"
                onMouseEnter={() => setIsInfoHovered(true)}
                onMouseLeave={() => setIsInfoHovered(false)}
              >
                <ScrollableText
                  text={(state.track?.title || t("player.nothing_playing")).toUpperCase()}
                  isParentHovered={isInfoHovered}
                  className={`text-[15px] font-extrabold leading-[18px] text-white tracking-tight truncate ${
                    isNocturne ? "font-serif" : isInitialD ? "italic" : ""
                  }`}
                  style={{ fontFamily: isNocturne ? "Georgia, serif" : "var(--font-inter), sans-serif" }}
                />
                {showLyrics && (state.lyricLine || state.nextLyricLine) ? (
                  <div className="mt-[2px] flex items-center gap-1.5 min-w-0">
                    <span
                      style={{ fontFamily: lyricsFontCss }}
                      className={`${overlayLyricSizeClass} leading-[14px] truncate ${
                        isNocturne
                          ? "text-[#fed7aa] font-serif italic"
                          : isCosmos
                            ? "text-cyan-200 font-semibold drop-shadow-[0_0_8px_rgba(56,189,248,0.8)]"
                            : isNebula
                              ? "nebula-aurora-lyrics font-bold"
                              : isInitialD
                                ? "bg-white text-[#141416] px-1.5 rounded-xs font-black italic uppercase text-[10px]"
                                : isNeoTokyo
                                  ? "text-[#fff0fa] font-bold drop-shadow-[0_0_8px_#ff71ce]"
                                  : "px-2 py-0.5 rounded-md bg-[var(--accent-primary,#00f59b)]/15 border-l-2 border-[var(--accent-primary,#00f59b)] text-[#f4f7f5] font-semibold"
                      }`}
                    >
                      {state.lyricLine ? `♪ ${state.lyricLine}` : `… ${state.nextLyricLine}`}
                    </span>
                  </div>
                ) : (
                  <ScrollableText
                    text={(state.track?.artist || t("player.choose_track")).toUpperCase()}
                    isParentHovered={isInfoHovered}
                    className={`mt-[2px] text-[11px] font-semibold leading-[14px] tracking-wide truncate ${
                      isInitialD ? "text-[#4ade80] font-mono" : isNeoTokyo ? "text-[#01cdfe]" : "text-white/85"
                    }`}
                    style={{ fontFamily: isInitialD ? "monospace" : "var(--font-inter), sans-serif" }}
                  />
                )}
              </div>

              {isNocturne && trackCover && (
                <div className="relative w-10 h-10 shrink-0 flex items-center justify-center">
                  <div
                    className="w-10 h-10 rounded-full overflow-hidden border border-[#d4a373]/70 shadow-md relative"
                    style={isPlaying ? { animation: "spin 12s linear infinite" } : undefined}
                  >
                    <CoverImage src={trackCover} alt="Vinyl" fill sizes="40px" className="object-cover" />
                    <div className="absolute inset-0 m-auto w-2.5 h-2.5 rounded-full bg-orange-400 border border-[#0e0c0a]" />
                  </div>
                  {/* Miniature Tonearm needle */}
                  <div
                    className={`absolute -top-0.5 right-0 w-1 h-5 origin-top rounded-full bg-gradient-to-b from-[#fef3c7] to-[#b45309] shadow transition-transform duration-500 ${
                      isPlaying ? "rotate-[18deg]" : "-rotate-[10deg]"
                    }`}
                  />
                </div>
              )}
            </div>

            {/* Theme-Exclusive Progress Scrubber + Timestamps */}
            <div
              data-no-toggle="true"
              className="flex flex-col gap-0.5 w-full"
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
            >
              <div
                className="relative w-full h-[20px] flex items-center cursor-pointer group select-none"
                onPointerDown={handleScrubberPointerDown}
                onPointerMove={handleScrubberPointerMove}
                onPointerUp={handleScrubberPointerUp}
              >
                {isNocturne ? (
                  /* 1. Nocturne Vinyl: Vintage AM/FM Radio Tuning Dial */
                  <div className="relative w-full h-[14px] rounded bg-black/45 border border-[#d4a373]/30 flex items-center justify-between px-1 overflow-hidden">
                    {Array.from({ length: 25 }).map((_, i) => (
                      <span
                        key={i}
                        className={`w-[1px] ${
                          i % 5 === 0 ? "h-2.5 bg-[#fed7aa]/65" : "h-1.5 bg-[#d4a373]/30"
                        }`}
                      />
                    ))}
                    <div
                      className="absolute inset-y-0 left-0 bg-orange-500/20 pointer-events-none"
                      style={{ width: `${progressRatio * 100}%` }}
                    />
                    <div
                      className="absolute top-0 bottom-0 w-[2px] -ml-[1px] bg-orange-400 shadow-[0_0_8px_#fb923c] pointer-events-none"
                      style={{ left: `${progressRatio * 100}%` }}
                    />
                  </div>
                ) : isCosmos ? (
                  /* 2. Cosmos: Orbital Trajectory Laser Track */
                  <div className="relative w-full h-[14px] flex items-center">
                    <div className="w-full h-[2px] rounded-full bg-cyan-400/20 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-blue-500 via-cyan-400 to-white shadow-[0_0_10px_#38bdf8]"
                        style={{ width: `${progressRatio * 100}%` }}
                      />
                    </div>
                    <div
                      className="absolute w-3 h-3 -ml-1.5 rounded-full border border-cyan-200 bg-cyan-400 shadow-[0_0_10px_#38bdf8] pointer-events-none"
                      style={{ left: `${progressRatio * 100}%` }}
                    />
                  </div>
                ) : isInitialD ? (
                  /* 4. Initial D: Segmented RPM LED Bar */
                  <div className="w-full h-[10px] flex items-center gap-[2px]">
                    {Array.from({ length: 22 }).map((_, idx) => {
                      const active = idx / 22 <= progressRatio;
                      const isRedline = idx >= 16;
                      return (
                        <div
                          key={idx}
                          className={`flex-1 h-full rounded-[1.5px] transition-colors ${
                            active
                              ? isRedline
                                ? "bg-red-500 shadow-[0_0_6px_#ef4444]"
                                : "bg-[#4ade80] shadow-[0_0_4px_rgba(74,222,128,0.5)]"
                              : "bg-white/15"
                          }`}
                        />
                      );
                    })}
                  </div>
                ) : isNeoTokyo ? (
                  /* 5. Neo Tokyo: Dual Neon Laser Beam */
                  <div className="relative w-full h-[14px] flex items-center">
                    <div className="w-full h-[3px] rounded-full bg-white/15 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#ff71ce] to-[#01cdfe] shadow-[0_0_10px_#ff71ce]"
                        style={{ width: `${progressRatio * 100}%` }}
                      />
                    </div>
                    <div
                      className="absolute w-2.5 h-2.5 -ml-1.25 rotate-45 bg-[#01cdfe] border border-white shadow-[0_0_10px_#01cdfe] pointer-events-none"
                      style={{ left: `${progressRatio * 100}%` }}
                    />
                  </div>
                ) : (
                  /* 3. Nébula: Animated Aurora Gradient SVG Wave */
                  <>
                    <svg
                      viewBox="0 0 380 18"
                      preserveAspectRatio="none"
                      className="w-full h-[14px] overflow-visible"
                      aria-hidden="true"
                    >
                      <defs>
                        <clipPath id="overlay-wave-progress">
                          <rect x="0" y="0" width={progressRatio * 380} height="18" />
                        </clipPath>
                        <linearGradient id="overlayNebulaAurora" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#a855f7" />
                          <stop offset="50%" stopColor="#22d3ee" />
                          <stop offset="100%" stopColor="#ec4899" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M0,9 Q18,5 36,9 T72,9 Q90,3 108,9 T144,9 Q162,4 180,9 T216,9 Q234,2 252,9 T288,9 Q306,4 324,9 T360,9 L380,9 L380,10.5 L0,10.5 Z"
                        fill="rgba(255,255,255,0.34)"
                      />
                      <path
                        d="M0,9 Q18,5 36,9 T72,9 Q90,3 108,9 T144,9 Q162,4 180,9 T216,9 Q234,2 252,9 T288,9 Q306,4 324,9 T360,9 L380,9 L380,10.5 L0,10.5 Z"
                        fill={isNebula ? "url(#overlayNebulaAurora)" : waveformFill}
                        clipPath="url(#overlay-wave-progress)"
                      />
                    </svg>
                    <div
                      className="absolute h-[13px] w-[13px] -ml-[6.5px] rounded-full shadow-[0_0_10px_rgba(34,211,238,0.9)] transition-transform group-hover:scale-115 pointer-events-none"
                      style={{ left: `${progressRatio * 100}%`, background: waveformFill }}
                    />
                  </>
                )}
              </div>

              <div className={`flex items-center justify-between text-[10px] font-semibold tabular-nums select-none drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)] ${
                isInitialD ? "text-[#4ade80] font-mono" : "text-white/85"
              }`}>
                <span>{formatTime(currentPosMs)}</span>
                {isCosmos && (
                  <span className="text-[8.5px] font-mono text-cyan-300/85 tracking-wider">
                    ORBIT SYNC · {Math.round(progressRatio * 100)}%
                  </span>
                )}
                {isInitialD && (
                  <span className="text-[8.5px] font-mono text-amber-400 tracking-wider">
                    {isPlaying ? "● DRIFTING" : "⏸ PIT STOP"}
                  </span>
                )}
                <span>{formatTime(durationMs)}</span>
              </div>
            </div>

            {/* Bottom Row: Theme-Styled Transport Controls */}
            <div
              data-no-toggle="true"
              className="flex items-center justify-center gap-6 w-full pb-0.5 drop-shadow-[0_2px_6px_rgba(0,0,0,0.75)]"
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                tabIndex={-1}
                data-no-toggle="true"
                onClick={(e) => {
                  e.stopPropagation();
                  sendAction({ type: "prev" });
                }}
                className={`flex h-[32px] w-[32px] items-center justify-center border-0 bg-transparent text-white/90 hover:text-white hover:bg-white/15 active:scale-90 transition-all outline-none cursor-pointer ${
                  isInitialD ? "rounded-[4px]" : "rounded-full"
                }`}
                aria-label="Previous"
                title="Anterior"
              >
                <SkipPrevious size={21} weight="Bold" />
              </button>

              <button
                type="button"
                tabIndex={-1}
                data-no-toggle="true"
                onClick={(e) => {
                  e.stopPropagation();
                  sendAction({ type: "togglePlay" });
                }}
                className={`relative inline-flex h-[36px] w-[36px] items-center justify-center backdrop-blur-sm hover:scale-105 active:scale-95 transition-all cursor-pointer ${
                  isNocturne
                    ? "rounded-lg bg-gradient-to-b from-[#3b2c21] to-[#1f1610] text-[#fed7aa] border-t border-white/30 border-b border-black/80 shadow-lg"
                    : isInitialD
                      ? "rounded-[5px] bg-white text-[#101014] border border-red-500 shadow-[2px_2px_0_#ef4444]"
                      : isNeoTokyo
                        ? "rounded-lg bg-[#ff71ce]/25 text-white border border-[#ff71ce] shadow-[0_0_16px_rgba(255,113,206,0.55)]"
                        : isCosmos
                          ? "rounded-full bg-cyan-500/25 text-cyan-100 border border-cyan-300/60 shadow-[0_0_16px_rgba(56,189,248,0.45)]"
                          : isNebula
                            ? "rounded-full bg-purple-500/30 text-white border border-purple-300/50 shadow-[0_0_16px_rgba(168,85,247,0.45)]"
                            : "rounded-full bg-[var(--accent-primary,#00f59b)] text-[var(--btn-primary-text,#05120a)] border border-white/25 shadow-[0_0_16px_var(--theme-glow-sm,rgba(0,245,155,0.45))]"
                }`}
                aria-label={isPlaying ? "Pause" : "Play"}
                title={isPlaying ? "Pausar" : "Reproducir"}
              >
                {isCosmos && isPlaying && (
                  <span className="absolute -inset-1 rounded-full border border-dashed border-cyan-300/60 cosmos-orbit-spinning pointer-events-none" />
                )}
                <span
                  className={`flex items-center justify-center transition-transform ${
                    isPlaying ? "" : "translate-x-[0.5px]"
                  }`}
                >
                  <PlayerMorphIcon
                    icon={isPlaying ? ICON_PAUSE : ICON_PLAY}
                    size={20}
                  />
                </span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                data-no-toggle="true"
                onClick={(e) => {
                  e.stopPropagation();
                  sendAction({ type: "next" });
                }}
                className={`flex h-[32px] w-[32px] items-center justify-center border-0 bg-transparent text-white/90 hover:text-white hover:bg-white/15 active:scale-90 transition-all outline-none cursor-pointer ${
                  isInitialD ? "rounded-[4px]" : "rounded-full"
                }`}
                aria-label="Next"
                title="Siguiente"
              >
                <SkipNext size={21} weight="Bold" />
              </button>

              <button
                type="button"
                tabIndex={-1}
                data-no-toggle="true"
                onClick={(e) => {
                  e.stopPropagation();
                  sendAction({ type: "like" });
                }}
                className={`flex h-[30px] w-[30px] items-center justify-center rounded-full border-0 bg-transparent transition-all outline-none cursor-pointer active:scale-90 ${
                  state.isLiked
                    ? "text-rose-400 drop-shadow-[0_0_8px_rgba(251,113,133,0.75)]"
                    : "text-white/85 hover:text-white hover:bg-white/15"
                }`}
                aria-label={state.isLiked ? "Unlike" : "Like"}
                title={state.isLiked ? "Quitar de favoritos" : "Favorito"}
              >
                {state.isLiked ? <HeartFill size={18} /> : <HeartLine size={18} />}
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}

export default OverlayPlayer;
