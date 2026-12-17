import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  PlayFill,
  PauseFill,
  LeftLine,
  RightLine,
  Refresh2Line,
  ExternalLinkLine,
  DiscFill,
  HeartFill,
  Music2Fill,
  AlbumFill,
} from "@mingcute/react";
import CoverImage from "@/features/covers/ui/CoverImage";
import { api, toClientTrack } from "@/shared/api";
import type { Track } from "@/shared/types";
import { playerEngine, usePlayerState } from "@/features/player";
import { useEffectiveLayoutId } from "@/features/settings/store/customizationStore";

export type CoverFlowItemKind = "album" | "playlist" | "artist" | "mix" | "likes";

export interface CoverFlowItem {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  coverUrls?: string[];
  kind: CoverFlowItemKind;
  href?: string;
  trackCount?: number;
  isOwned?: boolean;
  preloadedTracks?: Track[];
  badgeLabel?: string;
}

export interface CoverFlow3DProps {
  items: CoverFlowItem[];
  title?: string;
  subtitle?: string;
  className?: string;
  compact?: boolean;
}

function formatDurationMs(ms?: number): string {
  if (!ms || !Number.isFinite(ms) || ms <= 0) return "--:--";
  const totalSeconds = Math.floor(ms / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function formatTotalDuration(tracks: Track[]): string {
  const totalMs = tracks.reduce((sum, t) => sum + (t.durationMs || 0), 0);
  if (!totalMs) return "";
  const totalMins = Math.round(totalMs / 60000);
  return `${totalMins} min`;
}

// Per-item memory cache so flipping back and forth stays instant across renders
const backCoverTracksCache = new Map<string, Track[]>();

function getCacheKey(item: CoverFlowItem): string {
  return `${item.kind}:${item.id}`;
}

async function resolveTracksForItem(item: CoverFlowItem): Promise<Track[]> {
  if (item.preloadedTracks && item.preloadedTracks.length > 0) {
    return item.preloadedTracks;
  }

  const key = getCacheKey(item);
  const cached = backCoverTracksCache.get(key);
  if (cached) return cached;

  let resolved: Track[] = [];

  if (item.kind === "likes" || item.id === "__likes__") {
    const res = await api.listLikedTracks(50);
    resolved = (res.items || []).map((entry) => toClientTrack(entry.track));
  } else if (item.kind === "album") {
    const res = await api.getAlbum(item.id);
    resolved = (res.tracks || []).map((track) => toClientTrack(track));
  } else if (item.kind === "artist") {
    const res = await api.getArtist(item.id);
    resolved = (res.tracks || []).map((track) => toClientTrack(track));
  } else if (item.kind === "playlist") {
    if (item.isOwned) {
      try {
        const res = await api.getUserPlaylist(item.id);
        resolved = (res.items || []).map((entry) => ({
          ...toClientTrack(entry.track),
          playlistItemId: entry.id,
        }));
      } catch {
        const res = await api.getPlaylist(item.id);
        resolved = (res.tracks || []).map((track) => toClientTrack(track));
      }
    } else {
      try {
        const res = await api.getPlaylist(item.id);
        resolved = (res.tracks || []).map((track) => toClientTrack(track));
      } catch {
        const res = await api.getUserPlaylist(item.id);
        resolved = (res.items || []).map((entry) => ({
          ...toClientTrack(entry.track),
          playlistItemId: entry.id,
        }));
      }
    }
  }

  if (resolved.length > 0) {
    backCoverTracksCache.set(key, resolved);
  }
  return resolved;
}

function getThemeStageSkin(themeId: string) {
  switch (themeId) {
    case "nocturne-vinyl":
      return {
        stageBg:
          "bg-gradient-to-b from-[#17120e]/85 via-[#0f0c0a]/90 to-[#0a0807]/95 border border-amber-500/20",
        frontFrame:
          "border border-amber-400/30 shadow-[0_24px_48px_rgba(0,0,0,0.75),0_0_24px_rgba(212,163,115,0.12)]",
        backSleeve:
          "bg-gradient-to-br from-[#1f1914] via-[#15110d] to-[#0e0b08] border border-amber-400/35 text-amber-50",
        accentText: "text-amber-300",
        pillBg: "bg-amber-400 text-[#140e0a] hover:bg-amber-300",
        badgeTag: "CARÁTULA B · LP GATEFOLD",
        numColor: "text-amber-400/75",
      };
    case "initial-d":
      return {
        stageBg:
          "bg-gradient-to-b from-[#0f1014]/90 via-[#090a0d]/95 to-[#060608]/95 border border-white/15",
        frontFrame:
          "border-2 border-white/25 shadow-[0_24px_48px_rgba(0,0,0,0.85),0_0_24px_rgba(255,88,68,0.16)]",
        backSleeve:
          "bg-gradient-to-br from-[#16171d] via-[#0e0f13] to-[#08090b] border-2 border-red-400/40 text-zinc-100",
        accentText: "text-red-400",
        pillBg: "bg-red-500 text-white hover:bg-red-400",
        badgeTag: "EUROBEAT SLEEVE // SIDE B",
        numColor: "text-red-400/80 font-mono",
      };
    case "neo-tokyo":
      return {
        stageBg:
          "bg-gradient-to-b from-[#090d1b]/90 via-[#070a14]/95 to-[#05060d]/95 border border-cyan-400/25",
        frontFrame:
          "border border-cyan-300/40 shadow-[0_24px_50px_rgba(0,0,0,0.85),0_0_28px_rgba(34,211,238,0.2)]",
        backSleeve:
          "bg-gradient-to-br from-[#0d1428] via-[#080c18] to-[#060812] border border-cyan-400/40 text-cyan-50",
        accentText: "text-cyan-300",
        pillBg: "bg-cyan-400 text-[#05101c] hover:bg-cyan-300",
        badgeTag: "CYBER LINER // REV-B",
        numColor: "text-cyan-300/80 font-mono",
      };
    case "nebula":
      return {
        stageBg:
          "bg-gradient-to-b from-[#111328]/80 via-[#0b0d1d]/88 to-[#080914]/92 border border-indigo-300/20 backdrop-blur-xl",
        frontFrame:
          "border border-indigo-300/35 shadow-[0_24px_48px_rgba(0,0,0,0.72),0_0_26px_rgba(129,140,248,0.2)]",
        backSleeve:
          "bg-gradient-to-br from-[#181b36]/95 via-[#101226]/98 to-[#0a0b18] border border-indigo-300/35 text-indigo-50 backdrop-blur-xl",
        accentText: "text-indigo-300",
        pillBg: "bg-indigo-400 text-[#0b0d1e] hover:bg-indigo-300",
        badgeTag: "NEBULA BENTO · SIDE B",
        numColor: "text-indigo-300/80",
      };
    case "cosmos":
      return {
        stageBg:
          "bg-gradient-to-b from-white/[0.06] via-black/45 to-black/65 border border-white/15 backdrop-blur-xl",
        frontFrame:
          "border border-white/25 shadow-[0_24px_48px_rgba(0,0,0,0.75),0_0_24px_rgba(255,255,255,0.08)]",
        backSleeve:
          "bg-gradient-to-br from-[#181c24]/95 via-[#10131a]/98 to-[#0a0c11] border border-white/20 text-white backdrop-blur-xl",
        accentText: "text-sky-300",
        pillBg: "bg-white text-black hover:bg-white/90",
        badgeTag: "CONTRAPORTADA · TRACKLIST",
        numColor: "text-white/55 tabular-nums",
      };
    case "default":
    default:
      return {
        stageBg:
          "bg-gradient-to-b from-white/[0.04] via-black/45 to-black/70 border border-[var(--accent-primary,#00f59b)]/20 backdrop-blur-xl",
        frontFrame:
          "border border-[var(--accent-primary,#00f59b)]/30 shadow-[0_24px_48px_rgba(0,0,0,0.75),0_0_24px_var(--theme-glow-sm,rgba(0,245,155,0.16))]",
        backSleeve:
          "bg-gradient-to-br from-[#121619]/95 via-[#0c0f12]/98 to-[#080a0c] border border-[var(--accent-primary,#00f59b)]/30 text-white backdrop-blur-xl",
        accentText: "text-[var(--accent-primary,#00f59b)]",
        pillBg:
          "bg-[var(--accent-primary,#00f59b)] text-[var(--btn-primary-text,#05120a)] hover:brightness-110",
        badgeTag: "CONTRAPORTADA · TRACKLIST",
        numColor: "text-[var(--accent-primary,#00f59b)]/75 tabular-nums",
      };
  }
}

export default function CoverFlow3D({
  items,
  title,
  subtitle,
  className = "",
  compact = false,
}: CoverFlow3DProps) {
  const navigate = useNavigate();
  const { currentTrack, status } = usePlayerState();
  const isPlaying = status === "playing";
  const themeId = useEffectiveLayoutId();
  const skin = getThemeStageSkin(themeId);

  const [activeIndex, setActiveIndex] = useState(0);
  const [flippedKey, setFlippedKey] = useState<string | null>(null);
  const [tracksByKey, setTracksByKey] = useState<Record<string, Track[]>>({});
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [errorKey, setErrorKey] = useState<string | null>(null);

  const safeIndex = Math.min(activeIndex, Math.max(0, items.length - 1));
  const activeItem = items[safeIndex];
  const activeKey = activeItem ? getCacheKey(activeItem) : "";
  const isFlipped = Boolean(activeKey && flippedKey === activeKey);

  useEffect(() => {
    if (activeIndex >= items.length && items.length > 0) {
      setActiveIndex(items.length - 1);
    }
  }, [items.length, activeIndex]);

  const activeTracks = useMemo(() => {
    if (!activeItem) return [];
    if (activeItem.preloadedTracks && activeItem.preloadedTracks.length > 0) {
      return activeItem.preloadedTracks;
    }
    return tracksByKey[activeKey] ?? backCoverTracksCache.get(activeKey) ?? [];
  }, [activeItem, activeKey, tracksByKey]);

  const ensureTracksLoaded = useCallback(async (item: CoverFlowItem) => {
    const key = getCacheKey(item);
    if (item.preloadedTracks && item.preloadedTracks.length > 0) {
      return item.preloadedTracks;
    }
    const existing = backCoverTracksCache.get(key);
    if (existing) {
      setTracksByKey((prev) => (prev[key] ? prev : { ...prev, [key]: existing }));
      return existing;
    }

    setLoadingKey(key);
    setErrorKey(null);
    try {
      const tracks = await resolveTracksForItem(item);
      setTracksByKey((prev) => ({ ...prev, [key]: tracks }));
      return tracks;
    } catch {
      setErrorKey(key);
      return [];
    } finally {
      setLoadingKey((cur) => (cur === key ? null : cur));
    }
  }, []);

  const handleSelectIndex = useCallback((nextIdx: number) => {
    const clamped = Math.max(0, Math.min(items.length - 1, nextIdx));
    setActiveIndex(clamped);
    setFlippedKey(null);
  }, [items.length]);

  const handleFlipToggle = useCallback(() => {
    if (!activeItem) return;
    const key = getCacheKey(activeItem);
    if (flippedKey === key) {
      setFlippedKey(null);
      return;
    }
    setFlippedKey(key);
    void ensureTracksLoaded(activeItem);
  }, [activeItem, flippedKey, ensureTracksLoaded]);

  const handlePlayAll = useCallback(async () => {
    if (!activeItem) return;
    const tracks = await ensureTracksLoaded(activeItem);
    if (tracks.length > 0) {
      void playerEngine.playTrack(
        tracks[0],
        tracks,
        activeItem.title,
        activeItem.imageUrl || tracks[0].coverUrl,
      );
    } else if (activeItem.href) {
      navigate(activeItem.href);
    }
  }, [activeItem, ensureTracksLoaded, navigate]);

  const handlePlayTrackAt = useCallback(
    (track: Track, list: Track[]) => {
      if (!activeItem) return;
      if (currentTrack?.id === track.id) {
        playerEngine.togglePlayPause();
        return;
      }
      void playerEngine.playTrack(
        track,
        list,
        activeItem.title,
        activeItem.imageUrl || track.coverUrl,
      );
    },
    [activeItem, currentTrack?.id],
  );

  const cardSize = compact ? 236 : 272;
  const stageHeight = compact ? 320 : 376;

  if (items.length === 0) return null;

  return (
    <section
      className={`rounded-2xl overflow-hidden select-none ${skin.stageBg} ${className}`}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          handleSelectIndex(safeIndex - 1);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          handleSelectIndex(safeIndex + 1);
        } else if (e.key === " " || e.key === "Enter") {
          if (e.target === e.currentTarget) {
            e.preventDefault();
            handleFlipToggle();
          }
        }
      }}
      onWheel={(e) => {
        // Respond to trackpad horizontal swipe or Shift+wheel without blocking vertical page scroll
        if (Math.abs(e.deltaX) > 22 || (e.shiftKey && Math.abs(e.deltaY) > 12)) {
          e.preventDefault();
          const dir = e.deltaX !== 0 ? Math.sign(e.deltaX) : Math.sign(e.deltaY);
          handleSelectIndex(safeIndex + dir);
        }
      }}
    >
      {/* Top Bar */}
      {(title || subtitle) && (
        <div className="px-5 pt-4 pb-1 flex items-center justify-between gap-4">
          <div className="min-w-0">
            {title && (
              <div className="flex items-center gap-2">
                <DiscFill className={`w-4 h-4 shrink-0 ${skin.accentText}`} />
                <h3 className="text-[15px] font-semibold text-white truncate m-0">
                  {title}
                </h3>
              </div>
            )}
            {subtitle && (
              <p className="text-[12px] text-white/55 truncate mt-0.5 mb-0">{subtitle}</p>
            )}
          </div>
          <span className="text-[11px] font-medium text-white/50 tabular-nums shrink-0 px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/10">
            {safeIndex + 1} / {items.length}
          </span>
        </div>
      )}

      {/* 3D Perspective Stage */}
      <div
        className="relative w-full overflow-hidden flex items-center justify-center"
        style={{
          height: `${stageHeight}px`,
          perspective: "1150px",
          perspectiveOrigin: "50% 44%",
        }}
      >
        {/* Ambient spotlight behind centered cover */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] h-[220px] rounded-full blur-3xl opacity-30 transition-all duration-500"
          style={{
            background:
              themeId === "initial-d"
                ? "radial-gradient(circle, rgba(239,68,68,0.5), transparent 70%)"
                : themeId === "neo-tokyo"
                  ? "radial-gradient(circle, rgba(34,211,238,0.45), transparent 70%)"
                  : themeId === "nebula"
                    ? "radial-gradient(circle, rgba(129,140,248,0.5), transparent 70%)"
                    : "radial-gradient(circle, var(--accent-primary, #00f59b), transparent 70%)",
          }}
        />

        {/* Visible window of up to 9 cards (-4..+4) */}
        <div
          className="relative w-full h-full flex items-center justify-center"
          style={{ transformStyle: "preserve-3d" }}
        >
          {items.map((item, idx) => {
            const offset = idx - safeIndex;
            const abs = Math.abs(offset);
            if (abs > 4) return null;

            const isCenter = offset === 0;
            const sign = offset < 0 ? -1 : 1;
            const spreadBase = compact ? 132 : 154;
            const spreadStep = compact ? 62 : 74;
            const tx = isCenter ? 0 : sign * (spreadBase + (abs - 1) * spreadStep);
            const tz = isCenter ? (isFlipped ? 120 : 88) : -abs * 78;
            const ry = isCenter ? 0 : -sign * 46;
            const sc = isCenter ? (isFlipped ? 1.04 : 1) : Math.max(0.64, 1 - abs * 0.1);
            const opacity = isCenter ? 1 : Math.max(0.24, 1 - abs * 0.2);

            const itemFlipped = isCenter && isFlipped;
            const itemKey = getCacheKey(item);
            const isLoadingTracks = loadingKey === itemKey;
            const hasError = errorKey === itemKey;

            return (
              <div
                key={`${item.kind}:${item.id}:${idx}`}
                onClick={() => {
                  if (!isCenter) {
                    handleSelectIndex(idx);
                  }
                }}
                className={`absolute transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isCenter ? "cursor-default" : "cursor-pointer"
                }`}
                style={{
                  width: `${cardSize}px`,
                  height: `${cardSize}px`,
                  transform: `translateX(${tx}px) translateZ(${tz}px) rotateY(${ry}deg) scale(${sc})`,
                  opacity,
                  zIndex: 30 - abs,
                  transformStyle: "preserve-3d",
                }}
              >
                {/* 180-degree Flippable Inner Card */}
                <div
                  className="relative w-full h-full transition-transform duration-[650ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{
                    transformStyle: "preserve-3d",
                    transform: itemFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
                  }}
                >
                  {/* FRONT FACE */}
                  <div
                    className={`group absolute inset-0 rounded-xl overflow-hidden bg-zinc-900 ${skin.frontFrame}`}
                    style={{ backfaceVisibility: "hidden" }}
                    onClick={(e) => {
                      if (isCenter) {
                        e.stopPropagation();
                        handleFlipToggle();
                      }
                    }}
                  >
                    {item.kind === "likes" ? (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-rose-500/80 via-fuchsia-600/75 to-indigo-700/85">
                        <HeartFill className="w-16 h-16 text-white drop-shadow-lg" />
                        <span className="mt-2 text-xs font-semibold uppercase tracking-widest text-white/85">
                          Tus Me Gusta
                        </span>
                      </div>
                    ) : item.imageUrl ? (
                      <CoverImage
                        src={item.imageUrl}
                        alt={item.title}
                        loading={abs <= 1 ? "eager" : "lazy"}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    ) : item.coverUrls && item.coverUrls.length >= 4 ? (
                      <div className="grid grid-cols-2 grid-rows-2 w-full h-full">
                        {item.coverUrls.slice(0, 4).map((url, cIdx) => (
                          <CoverImage
                            key={cIdx}
                            src={url}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-zinc-800 to-zinc-950 text-white/35">
                        {item.kind === "album" ? (
                          <AlbumFill className="w-14 h-14" />
                        ) : (
                          <Music2Fill className="w-14 h-14" />
                        )}
                      </div>
                    )}

                    {/* Subtle vinyl edge peek on centered album in nocturne-vinyl */}
                    {isCenter && themeId === "nocturne-vinyl" && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute top-2 bottom-2 -right-3 w-6 rounded-r-full bg-gradient-to-b from-zinc-900 via-zinc-700 to-zinc-950 border border-white/10 opacity-0 group-hover:opacity-90 transition-opacity"
                      />
                    )}

                    {/* Center card overlay badge + flip prompt */}
                    {isCenter && (
                      <>
                        {item.badgeLabel && (
                          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-black/65 text-white/90 border border-white/15 backdrop-blur-md">
                            {item.badgeLabel}
                          </span>
                        )}
                        <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/85 via-black/45 to-transparent flex items-center justify-between opacity-95 group-hover:opacity-100 transition-opacity">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white/90">
                            <Refresh2Line className="w-3.5 h-3.5" />
                            <span>Girar 180° · Tracklist</span>
                          </span>
                          <button
                            type="button"
                            aria-label={`Reproducir ${item.title}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handlePlayAll();
                            }}
                            className={`w-8 h-8 rounded-full flex items-center justify-center shadow-lg border-0 cursor-pointer transition-transform hover:scale-105 active:scale-95 ${skin.pillBg}`}
                          >
                            <PlayFill className="w-4 h-4 translate-x-[1px]" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>

                  {/* BACK FACE — PHYSICAL CONTRAPORTADA */}
                  <div
                    className={`absolute inset-0 rounded-xl overflow-hidden flex flex-col ${skin.backSleeve}`}
                    style={{
                      backfaceVisibility: "hidden",
                      transform: "rotateY(180deg)",
                    }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {/* Back cover sleeve header */}
                    <div className="px-3.5 pt-3 pb-2 border-b border-white/10 flex items-start justify-between gap-2 shrink-0">
                      <div className="min-w-0">
                        <p className={`text-[9px] font-bold uppercase tracking-[0.14em] m-0 ${skin.accentText}`}>
                          {skin.badgeTag}
                        </p>
                        <h4 className="text-[13px] font-bold truncate mt-0.5 mb-0 text-white">
                          {item.title}
                        </h4>
                        <p className="text-[10px] text-white/55 truncate m-0">
                          {item.subtitle}
                          {activeTracks.length > 0 &&
                            ` · ${activeTracks.length} temas${
                              formatTotalDuration(activeTracks)
                                ? ` · ${formatTotalDuration(activeTracks)}`
                                : ""
                            }`}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          title="Reproducir todo"
                          onClick={() => void handlePlayAll()}
                          className={`w-7 h-7 rounded-full flex items-center justify-center border-0 cursor-pointer transition-transform hover:scale-105 ${skin.pillBg}`}
                        >
                          <PlayFill className="w-3.5 h-3.5 translate-x-[0.5px]" />
                        </button>
                        <button
                          type="button"
                          title="Volver a portada"
                          onClick={handleFlipToggle}
                          className="w-7 h-7 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 text-white border-0 cursor-pointer transition-colors"
                        >
                          <Refresh2Line className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Printed Tracklist */}
                    <div className="flex-1 overflow-y-auto px-2 py-1.5 space-y-0.5 scrollbar-thin">
                      {isLoadingTracks ? (
                        <div className="h-full flex flex-col items-center justify-center gap-2 text-white/55 text-[11px]">
                          <DiscFill className="w-6 h-6 animate-spin opacity-70" />
                          <span>Cargando caras y pistas...</span>
                        </div>
                      ) : hasError ? (
                        <div className="h-full flex flex-col items-center justify-center gap-2 text-center px-3">
                          <p className="text-[11px] text-white/60 m-0">
                            No se pudo cargar el tracklist.
                          </p>
                          <button
                            type="button"
                            onClick={() => void ensureTracksLoaded(item)}
                            className="px-2.5 py-1 rounded-md text-[11px] bg-white/10 hover:bg-white/20 text-white border-0 cursor-pointer"
                          >
                            Reintentar
                          </button>
                        </div>
                      ) : activeTracks.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center gap-2 text-center px-3 text-white/55 text-[11px]">
                          <span>Sin pistas disponibles en esta vista.</span>
                          {item.href && (
                            <button
                              type="button"
                              onClick={() => navigate(item.href!)}
                              className="px-2.5 py-1 rounded-md text-[11px] bg-white/10 hover:bg-white/20 text-white border-0 cursor-pointer"
                            >
                              Abrir colección
                            </button>
                          )}
                        </div>
                      ) : (
                        activeTracks.map((track, tIdx) => {
                          const isCurrent = currentTrack?.id === track.id;
                          const isCurrentPlaying = isCurrent && isPlaying;
                          return (
                            <button
                              key={`${track.id}-${tIdx}`}
                              type="button"
                              onClick={() => handlePlayTrackAt(track, activeTracks)}
                              className={`w-full flex items-center gap-2 px-2 py-1 rounded-md text-left border-0 cursor-pointer transition-colors ${
                                isCurrent
                                  ? "bg-white/15 text-white"
                                  : "bg-transparent hover:bg-white/[0.08] text-white/85"
                              }`}
                            >
                              <span className={`w-5 text-[10px] shrink-0 text-right ${skin.numColor}`}>
                                {isCurrentPlaying ? (
                                  <PauseFill className={`w-3 h-3 inline ${skin.accentText}`} />
                                ) : isCurrent ? (
                                  <PlayFill className={`w-3 h-3 inline ${skin.accentText}`} />
                                ) : (
                                  String(tIdx + 1).padStart(2, "0")
                                )}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div
                                  className={`text-[11px] font-medium truncate ${
                                    isCurrent ? skin.accentText : "text-white"
                                  }`}
                                >
                                  {track.title}
                                </div>
                                <div className="text-[9.5px] text-white/45 truncate">
                                  {track.artists}
                                </div>
                              </div>
                              <span className="text-[10px] text-white/45 tabular-nums shrink-0">
                                {formatDurationMs(track.durationMs)}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>

                    {/* Back cover footer bar */}
                    {item.href && (
                      <div className="px-3 py-1.5 border-t border-white/10 flex items-center justify-between bg-black/25 shrink-0">
                        <span className="text-[9.5px] uppercase tracking-wider text-white/40 font-mono">
                          SPOPLAYER · MASTER PRESS
                        </span>
                        <button
                          type="button"
                          onClick={() => navigate(item.href!)}
                          className={`inline-flex items-center gap-1 text-[10.5px] font-medium bg-transparent border-0 cursor-pointer hover:underline ${skin.accentText}`}
                        >
                          <span>Abrir completo</span>
                          <ExternalLinkLine className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Glossy Floor Reflection (hidden when card is flipped to keep text clean) */}
                {!itemFlipped && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-0 right-0 top-[calc(100%+6px)] h-16 rounded-xl overflow-hidden opacity-25 blur-[0.6px]"
                    style={{
                      transform: "scaleY(-1)",
                      WebkitMaskImage:
                        "linear-gradient(to bottom, rgba(0,0,0,0.48) 0%, transparent 82%)",
                      maskImage:
                        "linear-gradient(to bottom, rgba(0,0,0,0.48) 0%, transparent 82%)",
                    }}
                  >
                    {item.imageUrl ? (
                      <CoverImage
                        src={item.imageUrl}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-white/10" />
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Left / Right Chevrons */}
        <button
          type="button"
          aria-label="Elemento anterior"
          disabled={safeIndex <= 0}
          onClick={() => handleSelectIndex(safeIndex - 1)}
          className="absolute left-3 top-1/2 -translate-y-1/2 z-40 w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 text-white border border-white/15 backdrop-blur-md flex items-center justify-center cursor-pointer disabled:opacity-25 disabled:cursor-default transition-all"
        >
          <LeftLine className="w-5 h-5" />
        </button>

        <button
          type="button"
          aria-label="Siguiente elemento"
          disabled={safeIndex >= items.length - 1}
          onClick={() => handleSelectIndex(safeIndex + 1)}
          className="absolute right-3 top-1/2 -translate-y-1/2 z-40 w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 text-white border border-white/15 backdrop-blur-md flex items-center justify-center cursor-pointer disabled:opacity-25 disabled:cursor-default transition-all"
        >
          <RightLine className="w-5 h-5" />
        </button>
      </div>

      {/* Centered Active Info + Action Dock */}
      {activeItem && (
        <div className="px-5 pb-4 pt-1 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-white/[0.06] bg-black/25">
          <div className="min-w-0 text-center sm:text-left">
            <div className="text-[15px] font-semibold text-white truncate">
              {activeItem.title}
            </div>
            <div className="text-[12px] text-white/55 truncate">
              {activeItem.subtitle}
              {activeItem.trackCount ? ` · ${activeItem.trackCount} canciones` : ""}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleFlipToggle}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[12px] font-medium bg-white/10 hover:bg-white/18 text-white border border-white/15 cursor-pointer transition-colors"
            >
              <Refresh2Line className="w-3.5 h-3.5" />
              <span>{isFlipped ? "Ver portada" : "Contraportada"}</span>
            </button>

            <button
              type="button"
              onClick={() => void handlePlayAll()}
              className={`inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-[12px] font-semibold border-0 cursor-pointer transition-transform hover:scale-[1.03] active:scale-[0.97] ${skin.pillBg}`}
            >
              <PlayFill className="w-3.5 h-3.5" />
              <span>Reproducir</span>
            </button>

            {activeItem.href && (
              <button
                type="button"
                onClick={() => navigate(activeItem.href!)}
                className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/8 hover:bg-white/16 text-white/80 hover:text-white border border-white/12 cursor-pointer transition-colors"
                title="Abrir página completa"
              >
                <ExternalLinkLine className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
