import { useRef, useCallback, useMemo, useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import {
  SkipNext,
  SkipPrevious,
  MusicNote,
  Repeat,
  RepeatOne,
  Shuffle,
} from "@solar-icons/react";
import { HeartFill, HeartLine, SoundLineLine, ChartBarLine, WaveLine } from "@mingcute/react";
import {
  PlayerMorphIcon,
  ICON_PLAY,
  ICON_PAUSE,
} from "./morphPlayerIcons";
import { usePlayerState } from "../hooks/usePlayerState";
import { playerEngine } from "../engine/playerEngine";
import { isRadioContext, nextRepeatMode } from "../engine/radioMode";
import { useIsTrackLiked, useLikeTrack, useUnlikeTrack, useModalStore } from "@/features/library";
import { AnimatePresence, motion } from "framer-motion";
import { ArtistLink } from "@/features/artist";
import { useCoverReady, CoverImage } from "@/features/covers";
import ExplicitBadge from "@/shared/ui/ExplicitBadge";
import { VolumePicker } from "./VolumePicker";
import { TimelineSlider } from "./TimelineSlider";
import { useTranslation } from "@/languages";
import { TurntableTonearm } from "./TurntableTonearm";
import { useEffectiveLayoutId } from "@/features/settings/store/customizationStore";
import {
  getVinylDustFxEnabled,
  setVinylDustFxEnabled,
} from "../engine/equalizerEngine";

function PlayPauseIcon({ status }: { status: string }) {
  const loading = status === "loading";
  const playing = status === "playing";
  return (
    <span className="relative flex h-[24px] w-[24px] items-center justify-center">
      <span
        className={`absolute inset-0 flex items-center justify-center ${
          loading ? "opacity-0" : ""
        } transition-transform ${playing ? "" : "translate-x-[1px]"}`}
      >
        <PlayerMorphIcon
          icon={playing ? ICON_PAUSE : ICON_PLAY}
          size={24}
        />
      </span>
      {loading && (
        <span
          className="absolute h-[20px] w-[20px] animate-spin rounded-full border-[2px] border-current border-t-transparent"
          aria-label="Cargando reproducción"
        />
      )}
    </span>
  );
}

interface PlayerUiElementsProps {
  onDuration?: (duration: number) => void;
  onClose?: () => void;
}

export function PlayerUiElements({
  onDuration: _onDuration,
  onClose,
}: PlayerUiElementsProps) {
  const player = usePlayerState();
  const location = useLocation();
  const { t } = useTranslation();

  const themeId = useEffectiveLayoutId();

  const openEqualizer = useModalStore((s) => s.openEqualizer);
  const openStats = useModalStore((s) => s.openStats);
  const openZenVisualizer = useModalStore((s) => s.openZenVisualizer);

  const track = player.currentTrack;
  const coverUrl = track?.coverUrl || "";
  const trackTitle = track?.title || "Sin pista seleccionada";
  const trackArtists = track?.artists || "";
  const isPlaying = player.status === "playing";

  const isLiked = useIsTrackLiked(track?.id);
  const likeMutation = useLikeTrack();
  const unlikeMutation = useUnlikeTrack();
  const togglingRef = useRef(false);

  // Interactive visual controls per theme
  const [vinylRpm, setVinylRpm] = useState<"33" | "45">(() =>
    player.playbackRate >= 1.25 ? "45" : "33",
  );
  const [vinylPitch, setVinylPitch] = useState(0);
  const [vinylDustFx, setVinylDustFx] = useState(() => getVinylDustFxEnabled());

  const applyVinylSpeed = useCallback((rpm: "33" | "45", pitchPct: number) => {
    const baseRate = rpm === "45" ? 1.35 : 1.0;
    const targetRate = Number((baseRate * (1 + pitchPct / 100)).toFixed(2));
    playerEngine.setPlaybackRate(targetRate);
  }, []);

  const nebulaContainerRef = useRef<HTMLDivElement | null>(null);
  const [nebulaZenOrb, setNebulaZenOrb] = useState(false);

  const [cosmosSonarBusy, setCosmosSonarBusy] = useState(false);

  const [mangaSfx, setMangaSfx] = useState<string | null>(null);
  const [neoWireframe, setNeoWireframe] = useState(false);
  const [neoCrtCollapse, setNeoCrtCollapse] = useState(false);
  const [isTrackChoreoActive, setIsTrackChoreoActive] = useState(false);

  const prevTrackIdRef = useRef<string | undefined>(track?.id);
  const prevPlayingRef = useRef<boolean>(isPlaying);

  useEffect(() => {
    const trackChanged = prevTrackIdRef.current !== track?.id && track?.id !== undefined;
    const playToggled = prevPlayingRef.current !== isPlaying;
    const timers: number[] = [];

    if (trackChanged) {
      setIsTrackChoreoActive(true);
      timers.push(window.setTimeout(() => setIsTrackChoreoActive(false), 620));
    }

    if (themeId === "initial-d" && (trackChanged || playToggled)) {
      setMangaSfx(trackChanged ? "ドォォン!!" : isPlaying ? "ギャアア!!" : "キキィッ!");
      timers.push(window.setTimeout(() => setMangaSfx(null), 1450));
    }

    if (themeId === "neo-tokyo" && prevPlayingRef.current && !isPlaying) {
      setNeoCrtCollapse(true);
      timers.push(window.setTimeout(() => setNeoCrtCollapse(false), 460));
    }

    prevTrackIdRef.current = track?.id;
    prevPlayingRef.current = isPlaying;

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [track?.id, isPlaying, themeId]);

  const handleNebulaPointerMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const el = nebulaContainerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    el.style.setProperty("--nebula-mx", nx.toFixed(3));
    el.style.setProperty("--nebula-my", ny.toFixed(3));
  }, []);

  const handleNebulaPointerLeave = useCallback(() => {
    const el = nebulaContainerRef.current;
    if (!el) return;
    el.style.setProperty("--nebula-mx", "0");
    el.style.setProperty("--nebula-my", "0");
  }, []);

  const handleLikeToggle = useCallback(() => {
    if (!track || togglingRef.current) return;
    togglingRef.current = true;
    const onSettled = () => {
      togglingRef.current = false;
    };
    if (isLiked) {
      unlikeMutation.mutate(track.id, { onSettled });
    } else {
      likeMutation.mutate(track.id, { onSettled });
    }
  }, [track, isLiked, likeMutation, unlikeMutation]);

  const isCoverLoaded = useCoverReady(coverUrl);

  const upcomingTracks = useMemo(() => {
    if (!Array.isArray(player.queue) || player.queue.length === 0) return [];
    const currentIdx = track ? player.queue.findIndex((q) => q.id === track.id) : -1;
    const ordered = currentIdx >= 0
      ? [...player.queue.slice(currentIdx + 1), ...player.queue.slice(0, currentIdx)]
      : player.queue;
    return ordered.filter((q) => q.id !== track?.id).slice(0, 3);
  }, [player.queue, track]);

  const handleToggleShuffle = () => playerEngine.setShuffle(!player.shuffle);
  const handleToggleRepeat = () =>
    playerEngine.setRepeat(
      nextRepeatMode(player.repeat, isRadioContext(player.playbackContext)),
    );

  // Formato mm:ss para posición/duración
  const fmtTime = (ms: number) => {
    const s = Math.floor(ms / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };

  const renderArtistMeta = (className = "hover:text-[var(--accent-primary,#00f59b)] transition-colors") => (
    <div className="flex items-center gap-1.5 text-xs text-white/65 max-w-full truncate">
      {track?.explicit && (
        <ExplicitBadge className="!bg-[var(--accent-primary,#00f59b)]/20 !text-[var(--accent-primary,#00f59b)] !border !border-[var(--accent-primary,#00f59b)]/30 shrink-0" />
      )}
      <ArtistLink
        name={trackArtists}
        artistId={track?.artistId}
        artistList={track?.artistList}
        onNavigate={() => {
          if (location.pathname !== "/player") {
            onClose?.();
          }
        }}
        className={className}
      />
    </div>
  );

  const renderLikeIcon = (size = 17) => (
    <span className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <motion.span
        initial={false}
        animate={{ scale: isLiked ? 0.85 : 1, opacity: isLiked ? 0 : 1 }}
        transition={{ duration: 0.18 }}
        className="absolute inset-0 flex items-center justify-center"
      >
        <HeartLine size={size} />
      </motion.span>
      <motion.span
        initial={false}
        animate={{ scale: isLiked ? 1 : 0.75, opacity: isLiked ? 1 : 0 }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
        className="absolute inset-0 flex items-center justify-center"
      >
        <HeartFill size={size} />
      </motion.span>
    </span>
  );

  // =========================================================================
  // 1. NEBULA — Sapphire Bento Hi-Fi Style
  //    Inspiración: Sapphire UI — bento grid con tarjetas translúcidas violeta,
  //    artwork nítido y balance visual impecable sin saltos de layout
  // =========================================================================
  if (themeId === "nebula") {
    const posPercent = player.durationMs > 0
      ? Math.round((player.positionMs / player.durationMs) * 100)
      : 0;

    return (
      <div
        ref={nebulaContainerRef}
        onMouseMove={handleNebulaPointerMove}
        onMouseLeave={handleNebulaPointerLeave}
        className="spoplayer-player-shell flex flex-col items-center justify-center w-full max-w-[420px] px-3 select-none gap-2"
      >

        {/* Nebula floating ambient blobs & bioluminescent fluid motes reacting to cursor */}
        <div className="pointer-events-none" style={{ position: "fixed", inset: 0, overflow: "hidden", zIndex: 0 }}>
          <div className="nebula-fluid-follow w-full h-full relative">
            <div className="nebula-blob nebula-blob-a" style={{ width: 220, height: 220, top: "15%", left: "-5%", background: "radial-gradient(circle, rgba(139,92,246,0.14), transparent 70%)" }} />
            <div className="nebula-blob nebula-blob-b" style={{ width: 180, height: 180, bottom: "10%", right: "-4%", background: "radial-gradient(circle, rgba(192,132,252,0.10), transparent 70%)" }} />
            <div className="nebula-blob nebula-blob-a" style={{ width: 100, height: 100, top: "50%", left: "60%", background: "radial-gradient(circle, rgba(236,72,153,0.07), transparent 70%)", animationDelay: "-8s" }} />

            {/* Bioluminescent floating motes */}
            {[
              { bottom: "8%", left: "12%", size: 4, dur: "5.5s", delay: "0s", drift: "18px", bg: "rgba(168,85,247,0.75)" },
              { bottom: "22%", left: "42%", size: 3, dur: "4.8s", delay: "1.2s", drift: "-12px", bg: "rgba(6,182,212,0.75)" },
              { bottom: "5%", left: "78%", size: 5, dur: "6.2s", delay: "2.1s", drift: "14px", bg: "rgba(236,72,153,0.65)" },
              { bottom: "32%", left: "26%", size: 3, dur: "5.0s", delay: "0.7s", drift: "-15px", bg: "rgba(192,132,252,0.75)" },
              { bottom: "16%", left: "86%", size: 4, dur: "5.8s", delay: "3.0s", drift: "20px", bg: "rgba(56,189,248,0.75)" },
            ].map((m, idx) => (
              <div
                key={idx}
                className="nebula-mote"
                style={{
                  bottom: m.bottom,
                  left: m.left,
                  width: m.size,
                  height: m.size,
                  background: m.bg,
                  boxShadow: `0 0 8px ${m.bg}`,
                  "--dur": m.dur,
                  "--delay": m.delay,
                  "--drift": m.drift,
                } as React.CSSProperties}
              />
            ))}
          </div>
        </div>

        {/* Hero Artwork Card / Zen Plasma Core Orb Mode */}
        {nebulaZenOrb ? (
          <div className="relative w-full rounded-[18px] bg-[#161226]/95 border border-purple-500/35 nebula-chromatic-glass p-4 flex flex-col items-center justify-center overflow-hidden min-h-[155px]">
            <div className="nebula-iridescent-border rounded-[18px]" />
            <div className="absolute -top-6 -right-6 w-28 h-28 nebula-prism-edge pointer-events-none rounded-full" />
            {/* Plasma Core Orb with sound shockwaves (click toggles Play/Pause) */}
            <button
              type="button"
              onClick={() => void playerEngine.togglePlayPause()}
              title={isPlaying ? "Pausar reproducción" : "Reanudar reproducción"}
              aria-label={isPlaying ? "Pausar desde Orbe" : "Reproducir desde Orbe"}
              className="relative flex items-center justify-center w-24 h-24 rounded-full cursor-pointer border-0 bg-transparent p-0 group"
            >
              {isPlaying && (
                <>
                  <div className="absolute inset-0 rounded-full border border-cyan-400/50 nebula-plasma-wave" />
                  <div className="absolute inset-0 rounded-full border border-purple-400/50 nebula-plasma-wave" style={{ animationDelay: "0.8s" }} />
                  <div className="absolute inset-0 rounded-full border border-pink-400/40 nebula-plasma-wave" style={{ animationDelay: "1.6s" }} />
                </>
              )}
              <div className="relative w-20 h-20 rounded-full overflow-hidden border-2 border-purple-300/60 shadow-[0_0_28px_rgba(168,85,247,0.7)] group-hover:scale-105 transition-transform">
                {coverUrl ? (
                  <CoverImage src={coverUrl} alt={trackTitle} fill sizes="80px" className="object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-purple-950/60 text-purple-300">
                    <MusicNote size={26} />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-tr from-purple-500/20 via-cyan-300/20 to-pink-500/20 mix-blend-screen" />
              </div>
            </button>
            <div className="mt-2 text-center w-full px-4">
              <div className={`text-[15px] font-bold text-white truncate ${isPlaying ? "nebula-title-glow" : ""}`}>{trackTitle}</div>
              <div className="text-[10px] text-purple-200/70 truncate">{trackArtists}</div>
            </div>
            <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
              <button
                type="button"
                onClick={() => openZenVisualizer()}
                title="Abrir Visualizador Zen"
                className="px-2 py-0.5 rounded-full bg-cyan-500/25 border border-cyan-300/40 text-[8px] font-bold text-cyan-100 cursor-pointer hover:bg-cyan-500/45"
              >
                Zen Audio
              </button>
              <button
                type="button"
                onClick={() => setNebulaZenOrb(false)}
                className="px-2 py-0.5 rounded-full bg-purple-500/30 border border-purple-300/40 text-[8px] font-bold text-purple-100 cursor-pointer hover:bg-purple-500/50"
              >
                Vista Bento
              </button>
            </div>
          </div>
        ) : (
          <div className={`relative w-full rounded-[18px] bg-[#161226]/95 border border-purple-500/30 nebula-chromatic-glass overflow-hidden ${isTrackChoreoActive ? "nebula-choreo-ripple" : ""}`}>
            {/* Crystal Prism Edge Refraction */}
            <div className="absolute -top-6 -right-6 w-28 h-24 nebula-prism-edge pointer-events-none rotate-12 z-0" />
            {/* Iridescent animated border */}
            <div className="nebula-iridescent-border rounded-[18px]" />
            <div className="flex items-stretch gap-0 relative z-10">
              {/* Cover cuadrada nítida a la izquierda con brillo tornasol y sheen vivo */}
              <div className={`relative w-[115px] h-[115px] shrink-0 bg-[#0e0a1a] border-r border-purple-500/25 ${isPlaying ? "spoplayer-cover-living" : ""}`}>
                <div className="absolute inset-0 bg-gradient-to-tr from-purple-500/15 via-cyan-400/20 to-transparent mix-blend-screen pointer-events-none z-10" />
                {coverUrl ? (
                  <CoverImage
                    key={coverUrl}
                    src={coverUrl}
                    alt={trackTitle}
                    fill
                    sizes="115px"
                    priority
                    unoptimized
                    className={`object-cover ${!isCoverLoaded ? "animate-pulse" : ""}`}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-purple-400/50">
                    <MusicNote size={38} />
                  </div>
                )}
                <div className="absolute top-2 left-2 px-1.5 py-0.5 rounded-md bg-purple-600/90 text-white font-mono text-[8px] font-extrabold tracking-wider uppercase border border-purple-300/30">
                  Hi-Fi
                </div>
              </div>

              {/* Info derecha */}
              <div className="flex-1 p-3 flex flex-col justify-between min-w-0">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[9px] font-bold uppercase tracking-widest text-purple-300/80">Nebula Session</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setNebulaZenOrb(true)}
                        title="Activar Modo Orbe Plasma"
                        className="px-1.5 py-0.5 rounded-lg bg-cyan-500/15 border border-cyan-300/30 text-cyan-200 text-[8px] font-bold cursor-pointer hover:bg-cyan-500/30 transition-colors"
                      >
                        Orbe
                      </button>
                      <button
                        type="button"
                        aria-label={isLiked ? t("common.unlike") : t("common.like")}
                        onClick={handleLikeToggle}
                        className={`h-7 w-7 rounded-xl flex items-center justify-center border transition-all cursor-pointer ${
                          isLiked
                            ? "bg-purple-500/40 border-purple-400/70 text-purple-200"
                            : "bg-white/5 border-white/15 text-white/70 hover:text-white hover:border-purple-400/40"
                        }`}
                      >
                        {renderLikeIcon(14)}
                      </button>
                    </div>
                  </div>
                  <h2 className={`text-[17px] font-bold text-white leading-tight truncate mt-1 ${isPlaying ? "nebula-title-glow" : ""}`} title={trackTitle}>
                    {trackTitle}
                  </h2>
                  <div className="mt-0.5">{renderArtistMeta("hover:text-purple-300 transition-colors text-purple-200/70")}</div>
                </div>

                {/* Aurora Wave Spectrogram */}
                <div className="w-full h-1.5 overflow-hidden rounded-full bg-purple-950/40 border border-purple-500/20 my-1">
                  <div className="w-[200%] h-full flex nebula-aurora-wave">
                    <svg viewBox="0 0 400 8" preserveAspectRatio="none" className="w-1/2 h-full">
                      <defs>
                        <linearGradient id="nebulaAuroraGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#a855f7" />
                          <stop offset="50%" stopColor="#06b6d4" />
                          <stop offset="100%" stopColor="#ec4899" />
                        </linearGradient>
                      </defs>
                      <path d="M 0 4 Q 50 1, 100 4 T 200 4 T 300 4 T 400 4" fill="none" stroke="url(#nebulaAuroraGrad)" strokeWidth="2" />
                    </svg>
                    <svg viewBox="0 0 400 8" preserveAspectRatio="none" className="w-1/2 h-full">
                      <path d="M 0 4 Q 50 1, 100 4 T 200 4 T 300 4 T 400 4" fill="none" stroke="url(#nebulaAuroraGrad)" strokeWidth="2" />
                    </svg>
                  </div>
                </div>

                {/* Progress badge pill */}
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-200 text-[9px] font-semibold border border-purple-400/25">
                    {fmtTime(player.positionMs)} / {fmtTime(player.durationMs)}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-purple-600/30 text-purple-300 text-[9px] font-bold border border-purple-400/20">
                    {posPercent}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Timeline con Polvo Estelar Brillante */}
        <div className="relative w-full">
          <div className="pointer-events-none absolute -top-1 inset-x-4 flex justify-between z-10">
            {[
              { dur: "2.1s", delay: "0s" },
              { dur: "2.7s", delay: "0.7s" },
              { dur: "1.9s", delay: "1.2s" },
              { dur: "2.5s", delay: "0.4s" },
            ].map((sd, i) => (
              <span
                key={i}
                className="nebula-stardust text-[8px] text-cyan-200 drop-shadow-[0_0_4px_rgba(34,211,238,0.9)]"
                style={{ "--dur": sd.dur, "--delay": sd.delay } as React.CSSProperties}
              >
                ✦
              </span>
            ))}
          </div>
          <TimelineSlider
            positionMs={player.positionMs}
            durationMs={player.durationMs}
            onSeek={(pos) => playerEngine.seek(pos)}
            showTime
            size="md"
            className="w-full"
          />
        </div>

        {/* Bento Controls Card */}
        <div className="w-full rounded-[16px] bg-[#161226]/90 border border-purple-500/25 p-2.5 shadow-lg flex items-center justify-between gap-2">
          {/* Main playback buttons */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label={t("player.prev_track") || "Pista anterior"}
              onClick={() => void playerEngine.skipPrevious()}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white/80 hover:text-white hover:bg-purple-500/20 cursor-pointer border-0 bg-transparent transition-colors"
            >
              <SkipPrevious size={20} weight="Bold" />
            </button>
            <button
              type="button"
              aria-label={isPlaying ? (t("player.pause") || "Pausar") : (t("player.play") || "Reproducir")}
              onClick={() => void playerEngine.togglePlayPause()}
              className="w-11 h-11 rounded-xl bg-gradient-to-br from-violet-500 to-purple-700 text-white flex items-center justify-center shadow-[0_0_24px_rgba(139,92,246,0.6)] hover:scale-105 active:scale-95 transition-all cursor-pointer border-0"
            >
              <PlayPauseIcon status={player.status} />
            </button>
            <button
              type="button"
              aria-label={t("player.next_track") || "Siguiente pista"}
              onClick={() => void playerEngine.skipNext()}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white/80 hover:text-white hover:bg-purple-500/20 cursor-pointer border-0 bg-transparent transition-colors"
            >
              <SkipNext size={20} weight="Bold" />
            </button>
          </div>

          {/* Secondary modes */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleToggleShuffle}
              aria-label={player.shuffle ? t("player.shuffle_on") : t("player.shuffle_off")}
              className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer border-0 transition-colors ${
                player.shuffle ? "bg-purple-500/35 text-purple-200" : "bg-transparent text-white/50 hover:text-white"
              }`}
            >
              <Shuffle size={16} weight="Outline" />
            </button>
            <button
              type="button"
              onClick={handleToggleRepeat}
              aria-label={t(`player.repeat_${player.repeat}`) || "Repetir"}
              className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer border-0 transition-colors ${
                player.repeat !== "off" ? "bg-purple-500/35 text-purple-200" : "bg-transparent text-white/50 hover:text-white"
              }`}
            >
              {player.repeat === "one" ? <RepeatOne size={16} /> : <Repeat size={16} />}
            </button>
            <button
              type="button"
              onClick={openEqualizer}
              title="Ecualizador"
              className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer border-0 bg-transparent text-white/50 hover:text-purple-300 transition-colors"
            >
              <SoundLineLine size={16} />
            </button>
          </div>
        </div>

        {/* Upcoming Tracks Bento Card — altura estable sin saltos de layout */}
        <div className="w-full rounded-[16px] bg-[#161226]/90 border border-purple-500/20 p-2.5 shadow-md">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300/80">Próximas en cola</span>
            <span className="text-[9px] text-purple-400/60 font-medium">Bento Queue</span>
          </div>
          <div className="flex flex-col gap-1 min-h-[52px] justify-center">
            {upcomingTracks.length > 0 ? (
              upcomingTracks.slice(0, 2).map((nt) => (
                <button
                  key={`nebula-nt-${nt.id}`}
                  type="button"
                  onClick={() => void playerEngine.playTrack(nt, player.queue)}
                  className="flex items-center gap-2.5 px-2 py-1 rounded-lg hover:bg-purple-500/15 transition-colors cursor-pointer border-0 bg-transparent text-left"
                >
                  <div className="relative w-6 h-6 rounded-md overflow-hidden shrink-0 bg-purple-950/60 border border-purple-400/20">
                    {nt.coverUrl && <CoverImage src={nt.coverUrl} alt={nt.title} fill sizes="24px" className="object-cover" />}
                  </div>
                  <span className="text-[11px] font-semibold text-white truncate flex-1">{nt.title}</span>
                  <span className="text-[9px] text-purple-300/70 font-mono shrink-0">▶</span>
                </button>
              ))
            ) : (
              <div className="text-center py-2 text-purple-300/40 text-[11px]">Cola de reproducción vacía</div>
            )}
          </div>
        </div>

        {/* Footer: Volume + Zen */}
        <div className="w-full flex items-center gap-3 px-3.5 py-1.5 rounded-full bg-[#161226]/80 border border-purple-500/20">
          <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-purple-300/60 shrink-0">Vol</span>
          <VolumePicker className="flex-1" size="sm" />
          <button
            type="button"
            onClick={openZenVisualizer}
            className="px-2.5 py-1 rounded-full bg-purple-600/30 hover:bg-purple-600/50 text-purple-200 text-[9px] font-extrabold flex items-center gap-1 cursor-pointer border border-purple-400/30 shrink-0 transition-colors"
          >
            <WaveLine size={10} /> Zen
          </button>
        </div>

        {/* Nebula ambient starfield overlay inside player column */}
        <div className="pointer-events-none" style={{ position: "fixed", inset: 0, zIndex: 0 }}>
          {[
            { top: "8%",  left: "12%", size: 1.5, dur: "2.8s", delay: "0s" },
            { top: "22%", left: "80%", size: 2,   dur: "4.1s", delay: "1.2s" },
            { top: "45%", left: "5%",  size: 1,   dur: "3.3s", delay: "0.7s" },
            { top: "60%", left: "90%", size: 1.5, dur: "5.0s", delay: "2.5s" },
            { top: "75%", left: "30%", size: 2,   dur: "3.8s", delay: "0.4s" },
            { top: "35%", left: "55%", size: 1,   dur: "4.5s", delay: "1.8s" },
            { top: "88%", left: "72%", size: 1.5, dur: "2.5s", delay: "0.9s" },
            { top: "12%", left: "48%", size: 2.5, dur: "6.0s", delay: "3.1s" },
          ].map((s, i) => (
            <div
              key={i}
              className="cosmos-star"
              style={{
                top: s.top, left: s.left,
                width: s.size, height: s.size,
                "--duration": s.dur,
                "--delay": s.delay,
                opacity: 0.3,
              } as React.CSSProperties}
            />
          ))}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. INITIAL D — Manga Noir Graphite & High-Contrast Precision
  // =========================================================================
  if (themeId === "initial-d") {
    const trackIdx = player.currentIndex >= 0 ? player.currentIndex + 1 : 1;
    const progressRatio = player.durationMs > 0 ? player.positionMs / player.durationMs : 0;
    const gears = ["1ST", "2ND", "3RD", "4TH", "5TH", "6TH"];
    const currentGear = isPlaying ? gears[Math.min(5, Math.floor(progressRatio * 6))] : "N";

    return (
      <div className="spoplayer-player-shell relative flex flex-col items-center w-full max-w-[420px] px-3 select-none gap-2">

        {/* Manga Speedlines along screen borders */}
        <div className="initiald-speedlines pointer-events-none fixed inset-y-0 left-0 w-8 bg-gradient-to-r from-white/10 to-transparent z-0" />
        <div className="initiald-speedlines pointer-events-none fixed inset-y-0 right-0 w-8 bg-gradient-to-l from-white/10 to-transparent z-0" />

        {/* Dynamic Manga Onomatopoeia SFX Pop */}
        {mangaSfx && (
          <div className="initiald-manga-sfx pointer-events-none absolute -top-2 right-4 z-30 px-2.5 py-1 bg-white text-[#141416] font-extrabold text-sm tracking-tighter border-2 border-black shadow-[3px_3px_0_#ef4444]">
            {mangaSfx}
          </div>
        )}

        {/* JDM Touge Decal Header */}
        <div className="spoplayer-ambient-hud w-full flex items-center justify-between px-3 py-1 rounded-md bg-black/70 border border-white/10 text-[8px] font-mono tracking-widest text-zinc-300">
          <span className="font-extrabold text-white">藤原とうふ店 (自家用)</span>
          <span className="text-amber-400">PROJECT.D // TOUGE STAGE {String(trackIdx).padStart(2, "0")}</span>
        </div>

        {/* Overall Info Card — estilo Noir Precision */}
        <div className={`relative w-full rounded-[18px] bg-[#16161a]/95 border border-white/12 shadow-2xl overflow-hidden ${isTrackChoreoActive ? "initiald-choreo-slash" : ""}`}>
          {/* Halftone dots overlay — manga editorial feel */}
          <div className="initiald-halftone" />
          {/* CRT scanlines overlay */}
          <div className="initiald-scanlines" />
          {/* Large track number ghost stamp */}
          <div className="initiald-track-num">{String(trackIdx).padStart(2, "0")}</div>
          <div className="flex items-stretch gap-0">
            {/* Cover cuadrada a la izquierda */}
            <div className="relative w-[110px] h-[110px] shrink-0 bg-zinc-900 border-r border-white/10">
              {coverUrl ? (
                <CoverImage
                  key={coverUrl}
                  src={coverUrl}
                  alt={trackTitle}
                  fill
                  sizes="110px"
                  priority
                  unoptimized
                  className={`object-cover ${!isCoverLoaded ? "animate-pulse" : ""}`}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-zinc-500">
                  <MusicNote size={36} />
                </div>
              )}
              {/* Scanlines on cover */}
              <div className="initiald-scanlines" style={{ opacity: 0.6 }} />
              <div className="absolute top-2 left-2 px-1.5 py-0.5 rounded-md bg-white text-[#141416] font-mono text-[8px] font-extrabold tracking-widest uppercase">
                HI-RES
              </div>
            </div>

            {/* Info derecha */}
            <div className="flex-1 p-3 flex flex-col justify-between min-w-0">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-400">AE86 Cockpit</span>
                  <button
                    type="button"
                    aria-label={isLiked ? t("common.unlike") : t("common.like")}
                    onClick={handleLikeToggle}
                    className={`h-6 w-6 rounded-full flex items-center justify-center border transition-all cursor-pointer ${
                      isLiked ? "bg-white text-[#141416] border-white" : "bg-white/10 border-white/20 text-white hover:border-white/50"
                    }`}
                  >
                    {renderLikeIcon(12)}
                  </button>
                </div>
                <h2 className="text-[17px] font-extrabold text-white leading-tight truncate mt-0.5" title={trackTitle}>
                  {trackTitle}
                </h2>
                <div className="mt-0.5">{renderArtistMeta("hover:text-white transition-colors text-zinc-400")}</div>
              </div>

              {/* AE86 Phosphor-Green Digital Dash + Gear Indicator */}
              <div className="flex items-center gap-1.5 mt-2">
                <span className="px-2 py-0.5 rounded-md bg-[#06150c] text-[#4ade80] text-[9px] font-mono tracking-widest font-bold border border-emerald-500/35 shadow-[0_0_8px_rgba(74,222,128,0.28)]">
                  {fmtTime(player.positionMs)} / {fmtTime(player.durationMs)}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-black/80 border border-white/20 text-white text-[9px] font-mono font-extrabold flex items-center gap-1">
                  <span className={`w-1.5 h-1.5 rounded-full bg-red-500 ${isPlaying ? "initiald-shift-light" : "opacity-25"}`} />
                  [{currentGear} GEAR]
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Timeline */}
        <TimelineSlider
          positionMs={player.positionMs}
          durationMs={player.durationMs}
          onSeek={(pos) => playerEngine.seek(pos)}
          showTime
          size="md"
          className="w-full"
        />

        {/* Touge Telemetry Strip: Tachometer + G-Force Meter + Turbo Boost Gauge */}
        <div className="spoplayer-ambient-hud w-full grid grid-cols-[1fr_auto_auto] gap-1.5">
          {/* Racing Tachometer / RPM Redline Bar */}
          <div className="px-2.5 py-1.5 rounded-xl bg-black/75 border border-white/15 flex flex-col justify-between gap-1">
            <div className="flex items-center justify-between text-[6.5px] font-mono">
              <span className="font-bold text-zinc-400 tracking-wider">RPM x1000</span>
              <span className="font-extrabold text-red-500 tracking-wider">9.0K REDLINE</span>
            </div>
            <div className="flex-1 flex gap-0.5 items-center h-2.5">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((rpm) => {
                const isRedline = rpm >= 8;
                const isRevved = isPlaying ? (rpm <= 9) : (rpm <= 2);
                return (
                  <div
                    key={rpm}
                    className={`flex-1 h-full rounded-xs transition-colors ${
                      isRevved
                        ? isRedline
                          ? "bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.8)]"
                          : "bg-amber-400 shadow-[0_0_4px_rgba(251,191,36,0.5)]"
                        : "bg-white/10"
                    } ${isRedline && isPlaying ? "initiald-tach-active" : ""}`}
                  />
                );
              })}
            </div>
            <div className="flex justify-between text-[6px] font-mono text-emerald-400/80">
              <span>SHIFT LIGHT: {isPlaying ? "ARMED" : "IDLE"}</span>
              <span>TRUENO GT-APEX</span>
            </div>
          </div>

          {/* Circular G-Force Meter */}
          <div className="px-2 py-1.5 rounded-xl bg-black/75 border border-white/15 flex flex-col items-center justify-center min-w-[58px]">
            <div className="relative w-8 h-8 rounded-full border border-white/25 bg-zinc-950 flex items-center justify-center">
              <span className="absolute inset-x-0 top-1/2 h-px bg-white/15" />
              <span className="absolute inset-y-0 left-1/2 w-px bg-white/15" />
              <span
                className={`w-1.5 h-1.5 rounded-full bg-red-500 shadow-[0_0_6px_#ef4444] ${
                  isPlaying ? "initiald-gforce-dot-active" : ""
                }`}
              />
            </div>
            <span className="text-[6px] font-mono text-zinc-300 mt-0.5">
              {isPlaying ? "0.95G LAT" : "0.00G"}
            </span>
          </div>

          {/* Analog Turbo Boost Gauge (-1.0 to +1.5 BAR) */}
          <div className="px-2 py-1.5 rounded-xl bg-black/75 border border-white/15 flex flex-col items-center justify-center min-w-[60px]">
            <div className="relative w-8 h-8 rounded-full border border-white/25 bg-zinc-950 flex items-end justify-center overflow-hidden">
              <svg viewBox="0 0 40 40" className="absolute inset-0 w-full h-full">
                <path d="M 8 30 A 14 14 0 1 1 32 30" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
                <path d="M 25 10 A 14 14 0 0 1 32 30" fill="none" stroke="rgba(239,68,68,0.85)" strokeWidth="2.2" />
              </svg>
              <div
                className={`w-0.5 h-3.5 bg-red-500 shadow-[0_0_4px_#ef4444] mb-3.5 ${
                  isPlaying ? "initiald-boost-active" : "initiald-boost-idle"
                }`}
              />
            </div>
            <span className="text-[6px] font-mono text-amber-400 mt-0.5">
              {isPlaying ? "+1.4 BAR" : "-0.8 BAR"}
            </span>
          </div>
        </div>

        {/* Transport capsule — estilo "black pill" carbon fiber */}
        <div className="w-full flex items-center justify-between px-5 py-2.5 rounded-full initiald-carbon-card border border-white/20 text-white shadow-xl">
          <button
            type="button"
            onClick={handleToggleShuffle}
            aria-label={player.shuffle ? t("player.shuffle_on") : t("player.shuffle_off")}
            className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer border-0 ${
              player.shuffle ? "bg-white/25 text-white" : "bg-transparent text-white/50 hover:text-white"
            }`}
          >
            <Shuffle size={15} weight="Outline" />
          </button>

          <button
            type="button"
            aria-label={t("player.prev_track") || "Pista anterior"}
            onClick={() => void playerEngine.skipPrevious()}
            className="w-9 h-9 rounded-full flex items-center justify-center text-white hover:bg-white/15 cursor-pointer border-0 bg-transparent"
          >
            <SkipPrevious size={21} weight="Bold" />
          </button>

          <button
            type="button"
            aria-label={isPlaying ? (t("player.pause") || "Pausar") : (t("player.play") || "Reproducir")}
            onClick={() => void playerEngine.togglePlayPause()}
            className="w-11 h-9 rounded-full bg-white text-[#141416] flex items-center justify-center hover:bg-zinc-200 active:scale-95 transition-transform cursor-pointer border-0 shadow-md font-bold"
          >
            <PlayPauseIcon status={player.status} />
          </button>

          <button
            type="button"
            aria-label={t("player.next_track") || "Siguiente pista"}
            onClick={() => void playerEngine.skipNext()}
            className="w-9 h-9 rounded-full flex items-center justify-center text-white hover:bg-white/15 cursor-pointer border-0 bg-transparent"
          >
            <SkipNext size={21} weight="Bold" />
          </button>

          <button
            type="button"
            onClick={handleToggleRepeat}
            aria-label={t(`player.repeat_${player.repeat}`) || "Repetir"}
            className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer border-0 ${
              player.repeat !== "off" ? "bg-white/25 text-white" : "bg-transparent text-white/50 hover:text-white"
            }`}
          >
            {player.repeat === "one" ? <RepeatOne size={15} /> : <Repeat size={15} />}
          </button>
        </div>

        {/* Task-list Queue — estilo Noir Telemetry */}
        <div className="w-full rounded-[18px] bg-[#16161a]/95 border border-white/12 p-3 shadow-md">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-white">Próximas en cola ({upcomingTracks.length})</span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={openEqualizer}
                className="px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/20 text-white text-[9px] font-semibold flex items-center gap-1 cursor-pointer border-0"
              >
                <SoundLineLine size={10} /> EQ
              </button>
              <button
                type="button"
                onClick={openStats}
                className="px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/20 text-white text-[9px] font-semibold flex items-center gap-1 cursor-pointer border-0"
              >
                <ChartBarLine size={10} /> Stats
              </button>
            </div>
          </div>

          {upcomingTracks.length > 0 ? (
            <div className="flex flex-col gap-1">
              {upcomingTracks.slice(0, 2).map((nextTrack, i) => (
                <button
                  key={`nt-${nextTrack.id}`}
                  type="button"
                  onClick={() => void playerEngine.playTrack(nextTrack, player.queue)}
                  className="flex items-center gap-2.5 px-2 py-1.5 rounded-xl hover:bg-white/10 transition-colors cursor-pointer border-0 bg-transparent text-left"
                >
                  <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 text-[8px] font-bold ${i === 0 ? "border-white bg-white text-[#141416]" : "border-zinc-600 text-transparent"}`}>
                    {i === 0 ? "▶" : ""}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11.5px] font-semibold text-white truncate">{nextTrack.title}</div>
                    <div className="text-[9.5px] text-zinc-400 truncate">{nextTrack.artists}</div>
                  </div>
                  <div className="relative w-7 h-7 rounded-lg overflow-hidden shrink-0 bg-zinc-800">
                    {nextTrack.coverUrl && (
                      <CoverImage src={nextTrack.coverUrl} alt={nextTrack.title} fill sizes="28px" className="object-cover" />
                    )}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="text-center py-2 text-zinc-500 text-[11px]">Cola vacía</div>
          )}
        </div>

        {/* Footer: Volume + Zen */}
        <div className="w-full flex items-center gap-3 px-3 py-2 rounded-full bg-[#16161a]/85 border border-white/12">
          <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-zinc-400 shrink-0">Vol</span>
          <VolumePicker className="flex-1" size="sm" />
          <button
            type="button"
            onClick={openZenVisualizer}
            className="px-2.5 py-1 rounded-full bg-white text-[#141416] text-[9px] font-extrabold flex items-center gap-1 cursor-pointer border-0 shrink-0 hover:bg-zinc-200 transition-colors"
          >
            <WaveLine size={10} /> Zen
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3. COSMOS — Deep Space Mission Orbital
  //    Clean glass cards, smooth orbital rotation without reset jitter,
  //    Observatory HUD, Radar, Keplerian Orbit & Pulsar Radiation Spectrum
  // =========================================================================
  if (themeId === "cosmos") {
    const orbitProgress = player.durationMs > 0
      ? Math.min(1, Math.max(0, player.positionMs / player.durationMs))
      : 0;
    const keplerAngle = orbitProgress * Math.PI * 2 - Math.PI / 2;
    const shipX = 48 + Math.cos(keplerAngle) * 38;
    const shipY = 18 + Math.sin(keplerAngle) * 11;

    return (
      <div className="spoplayer-player-shell flex flex-col items-center justify-center w-full max-w-[420px] px-3 select-none gap-2">

        {/* Cosmos star field overlay — fixed behind the player column */}
        <div className="pointer-events-none" style={{ position: "fixed", inset: 0, overflow: "hidden", zIndex: 0 }}>
          {/* Scan-line sweeping effect */}
          <div className="cosmos-scanline" />
          {/* Constellation line mesh */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-25">
            <line x1="8%" y1="5%" x2="35%" y2="28%" stroke="#38bdf8" strokeWidth="0.8" strokeDasharray="3 3" />
            <line x1="35%" y1="28%" x2="50%" y2="20%" stroke="#38bdf8" strokeWidth="0.8" strokeDasharray="3 3" />
            <line x1="50%" y1="20%" x2="78%" y2="14%" stroke="#38bdf8" strokeWidth="0.8" strokeDasharray="3 3" />
            <line x1="18%" y1="57%" x2="40%" y2="65%" stroke="#818cf8" strokeWidth="0.8" strokeDasharray="3 3" />
            <line x1="40%" y1="65%" x2="61%" y2="70%" stroke="#818cf8" strokeWidth="0.8" strokeDasharray="3 3" />
          </svg>
          {/* Stars */}
          {[
            { top: "5%",  left: "8%",  size: 1,   dur: "3.1s", delay: "0s"   },
            { top: "14%", left: "78%", size: 1.5, dur: "5.2s", delay: "1.1s" },
            { top: "28%", left: "35%", size: 2,   dur: "4.0s", delay: "2.3s" },
            { top: "42%", left: "92%", size: 1,   dur: "3.7s", delay: "0.5s" },
            { top: "57%", left: "18%", size: 2.5, dur: "6.0s", delay: "1.8s" },
            { top: "70%", left: "61%", size: 1,   dur: "4.4s", delay: "3.2s" },
            { top: "82%", left: "5%",  size: 1.5, dur: "2.9s", delay: "0.8s" },
            { top: "90%", left: "86%", size: 2,   dur: "5.5s", delay: "2.0s" },
            { top: "20%", left: "50%", size: 1,   dur: "3.4s", delay: "1.4s" },
            { top: "65%", left: "40%", size: 1.5, dur: "4.8s", delay: "0.3s" },
          ].map((s, i) => (
            <div
              key={i}
              className="cosmos-star"
              style={{
                top: s.top, left: s.left,
                width: s.size, height: s.size,
                "--duration": s.dur,
                "--delay": s.delay,
              } as React.CSSProperties}
            />
          ))}
        </div>

        {/* Astronomic Navigational HUD + Deep Space Telemetry Console */}
        <div className="spoplayer-ambient-hud w-full flex flex-col gap-0.5 px-3 py-1 rounded-lg bg-[#081226]/85 border border-blue-400/25 text-[8px] font-mono text-blue-200/80 shadow-md backdrop-blur-md">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 cosmos-hud-beacon shadow-[0_0_6px_#38bdf8]" />
              <span>SYS: DEEP SPACE · RA 14h 29m · DEC -62°40&apos;</span>
            </div>
            <span className="text-cyan-300 font-semibold tracking-wider">VEL 1.0c · ORBIT 408 KM</span>
          </div>
          <div className="text-[7px] text-cyan-400/75 tracking-wider truncate">
            {isPlaying
              ? "[DSN LINK 8.4 GHz: SIGNAL LOCKED // LATENCY: 1.2s // TELEMETRY NOMINAL]"
              : "[DSN LINK 8.4 GHz: STANDBY MODE // CARRIER IDLE]"}
          </div>
        </div>

        {/* Hero Mission Card — Observatory Dome Window Frame */}
        <div className="relative w-full rounded-[18px] bg-[#0c1833]/90 border-2 border-blue-400/30 p-3 backdrop-blur-xl shadow-[0_8px_32px_rgba(10,25,60,0.5),inset_0_0_18px_rgba(56,189,248,0.1)] flex items-center gap-4">
          {/* Observatory Window Beveled Corner Brackets & Hex Rivets */}
          <span className="absolute top-1.5 left-1.5 w-2 h-2 border-t-2 border-l-2 border-cyan-400/60 pointer-events-none" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 border-t-2 border-r-2 border-cyan-400/60 pointer-events-none" />
          <span className="absolute bottom-1.5 left-1.5 w-2 h-2 border-b-2 border-l-2 border-cyan-400/60 pointer-events-none" />
          <span className="absolute bottom-1.5 right-1.5 w-2 h-2 border-b-2 border-r-2 border-cyan-400/60 pointer-events-none" />
          <span className="absolute top-2 left-1/2 -translate-x-1/2 flex gap-1 pointer-events-none">
            <span className="w-1 h-1 rounded-full bg-blue-300/40" />
            <span className="w-1 h-1 rounded-full bg-blue-300/40" />
          </span>

          {/* Orbital spherical artwork with continuous CSS animation + satellite dot */}
          <div className="relative w-[100px] h-[100px] shrink-0 flex items-center justify-center">
            <div
              className={`absolute inset-0 rounded-full border border-dashed border-blue-400/40 pointer-events-none ${
                isPlaying ? "cosmos-orbit-spinning" : "cosmos-orbit-paused"
              }`}
            />
            {/* Tilted Planetary Ring */}
            <div className="cosmos-planetary-ring" />
            {/* Orbital satellite dot */}
            {isPlaying && (
              <div
                className="cosmos-satellite-dot"
                style={{ transformOrigin: "0 0" }}
              />
            )}
            <div className="absolute inset-2 rounded-full bg-blue-500/20 blur-xl pointer-events-none" />
            <div className={`relative w-[80px] h-[80px] rounded-full overflow-hidden border-2 border-blue-400/50 shadow-[0_0_24px_rgba(37,99,235,0.45)] bg-[#081226] ${isTrackChoreoActive ? "cosmos-choreo-warp" : ""}`}>
              {isPlaying && <div className="cosmos-anamorphic-flare" />}
              {coverUrl ? (
                <CoverImage
                  key={coverUrl}
                  src={coverUrl}
                  alt={trackTitle}
                  fill
                  sizes="80px"
                  priority
                  unoptimized
                  className={`object-cover ${!isCoverLoaded ? "animate-pulse" : ""}`}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-blue-300/40">
                  <MusicNote size={28} />
                </div>
              )}
            </div>
          </div>

          {/* Mission Brief info */}
          <div className="flex-1 min-w-0 flex flex-col justify-center">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[9px] font-bold uppercase tracking-widest text-blue-300/80">
                Cosmos • Orbit
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={openEqualizer}
                  title="Ecualizador"
                  className="w-6 h-6 rounded-md border border-blue-400/25 bg-blue-500/10 hover:bg-blue-500/25 text-blue-200 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <SoundLineLine size={11} />
                </button>
                <button
                  type="button"
                  onClick={openStats}
                  title="Estadísticas"
                  className="w-6 h-6 rounded-md border border-blue-400/25 bg-blue-500/10 hover:bg-blue-500/25 text-blue-200 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <ChartBarLine size={11} />
                </button>
              </div>
            </div>

            <h2 className="text-[18px] font-bold text-white leading-tight truncate mt-1" title={trackTitle}>
              {trackTitle}
            </h2>
            <div className="mt-0.5">{renderArtistMeta("hover:text-blue-300 transition-colors text-blue-200/75")}</div>

            <div className="mt-2.5 flex items-center gap-2">
              <button
                type="button"
                aria-label={isLiked ? t("common.unlike") : t("common.like")}
                onClick={handleLikeToggle}
                className={`h-6 px-2.5 rounded-full text-[9.5px] font-semibold border flex items-center gap-1 cursor-pointer transition-all ${
                  isLiked
                    ? "bg-blue-500/30 border-blue-400/60 text-blue-200"
                    : "bg-blue-900/30 border-blue-400/20 text-blue-200/70 hover:text-white hover:border-blue-400/40"
                }`}
              >
                {renderLikeIcon(11)} {isLiked ? "Guardada" : "Guardar"}
              </button>
              <button
                type="button"
                onClick={() => void playerEngine.togglePlayPause()}
                title={isPlaying ? "Pausar transmisión" : "Reanudar transmisión"}
                className="px-2 py-0.5 rounded-full bg-blue-500/15 hover:bg-blue-500/30 text-blue-300 text-[9px] font-mono border border-blue-400/25 hover:border-blue-400/50 cursor-pointer transition-colors"
              >
                {isPlaying ? "● TRANSMITIENDO" : "⏸ PAUSADO"}
              </button>
            </div>
          </div>
        </div>

        {/* Orbital Radar + Keplerian Trajectory + Pulsar Radiation Strip */}
        <div className="spoplayer-ambient-hud w-full grid grid-cols-[auto_1fr] gap-2">
          {/* Circular Cyan Orbital Radar — launches Radio Station from current track */}
          <button
            type="button"
            disabled={!track || cosmosSonarBusy}
            onClick={() => {
              if (!track || cosmosSonarBusy) return;
              setCosmosSonarBusy(true);
              void playerEngine.startRadioStation(track).finally(() => {
                window.setTimeout(() => setCosmosSonarBusy(false), 600);
              });
            }}
            title={track ? "Escanear pistas similares e iniciar estación de radio" : "Selecciona una pista para escanear"}
            className="rounded-[14px] bg-[#081226]/90 hover:bg-[#0d1d3d] border border-blue-400/25 hover:border-cyan-400/60 p-2 flex flex-col items-center justify-center min-w-[72px] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <div className="relative w-11 h-11 rounded-full border border-cyan-400/40 bg-[#050d1c] overflow-hidden flex items-center justify-center">
              <div className="absolute inset-2 rounded-full border border-cyan-400/20" />
              <div className="absolute inset-x-0 top-1/2 h-px bg-cyan-400/20" />
              <div className="absolute inset-y-0 left-1/2 w-px bg-cyan-400/20" />
              <div
                className="absolute inset-0 rounded-full cosmos-radar-beam"
                style={{ animationPlayState: isPlaying || cosmosSonarBusy ? "running" : "paused" }}
              />
              <span className="w-1 h-1 rounded-full bg-cyan-300 shadow-[0_0_4px_#38bdf8]" />
              <span className="absolute top-2 right-2.5 w-1 h-1 rounded-full bg-sky-300 cosmos-radar-blip" />
              <span className="absolute bottom-2.5 left-2 w-1 h-1 rounded-full bg-indigo-300 cosmos-radar-blip" style={{ animationDelay: "0.8s" }} />
            </div>
            <span className="text-[6.5px] font-mono text-cyan-300/80 uppercase tracking-wider mt-1">
              {cosmosSonarBusy ? "ESCANEANDO" : "SONAR SCAN"}
            </span>
          </button>

          {/* Keplerian Trajectory + Cosmic Radiation Spectrum */}
          <div className="rounded-[14px] bg-[#081226]/90 border border-blue-400/25 px-2.5 py-2 flex flex-col justify-between">
            <div className="flex items-center justify-between text-[7px] font-mono text-blue-300/75">
              <span>KEPLER · 0.98 AU ➔ 1.42 AU</span>
              <span className="text-cyan-300">{Math.round(orbitProgress * 100)}% ORBIT</span>
            </div>
            <div className="flex items-center gap-2 my-0.5">
              {/* Elliptical Orbit SVG */}
              <svg viewBox="0 0 96 36" className="w-[96px] h-[28px] shrink-0">
                <ellipse cx="48" cy="18" rx="38" ry="11" fill="none" stroke="rgba(56,189,248,0.28)" strokeWidth="1" strokeDasharray="2 2" />
                <circle cx="34" cy="18" r="3" fill="#38bdf8" opacity="0.85" />
                <circle cx={shipX} cy={shipY} r="2.6" fill="#ffffff" />
                <circle cx={shipX} cy={shipY} r="5" fill="rgba(56,189,248,0.35)" />
              </svg>
              {/* Quasar / Pulsar Electromagnetic Spectrum */}
              <div className="flex-1 flex items-end gap-[2px] h-6">
                {[0.38, 0.72, 0.54, 0.92, 0.65, 0.42, 0.85, 0.98, 0.6, 0.78, 0.46, 0.68].map((amp, idx) => {
                  const passed = idx / 12 <= orbitProgress;
                  return (
                    <div
                      key={idx}
                      className={`flex-1 rounded-t-xs transition-all duration-300 ${
                        passed ? "bg-cyan-400 shadow-[0_0_5px_rgba(56,189,248,0.65)]" : "bg-blue-400/20"
                      }`}
                      style={{ height: `${Math.max(18, (isPlaying ? amp : amp * 0.45) * 100)}%` }}
                    />
                  );
                })}
              </div>
            </div>
            <div className="text-[6.5px] font-mono text-blue-300/55 uppercase tracking-wider">
              QUASAR RADIATION BAND · 1420 MHz H-LINE
            </div>
          </div>
        </div>

        {/* Timeline Slider — única y sin duplicados */}
        <TimelineSlider
          positionMs={player.positionMs}
          durationMs={player.durationMs}
          onSeek={(pos) => playerEngine.seek(pos)}
          showTime
          size="md"
          className="w-full"
        />

        {/* Controles de reproducción — Mission Transport Capsule */}
        <div className="w-full rounded-[16px] bg-[#0c1833]/85 border border-blue-400/25 px-4 py-2 shadow-lg flex items-center justify-between">
          <button
            type="button"
            onClick={handleToggleShuffle}
            aria-label={player.shuffle ? t("player.shuffle_on") : t("player.shuffle_off")}
            className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer border-0 transition-colors ${
              player.shuffle ? "bg-blue-500/35 text-blue-200" : "bg-transparent text-blue-200/50 hover:text-white"
            }`}
          >
            <Shuffle size={16} weight="Outline" />
          </button>
          <button
            type="button"
            aria-label={t("player.prev_track") || "Pista anterior"}
            onClick={() => void playerEngine.skipPrevious()}
            className="w-9 h-9 rounded-full flex items-center justify-center text-white/85 hover:bg-blue-500/20 cursor-pointer border-0 bg-transparent transition-colors"
          >
            <SkipPrevious size={21} weight="Bold" />
          </button>
          <button
            type="button"
            aria-label={isPlaying ? (t("player.pause") || "Pausar") : (t("player.play") || "Reproducir")}
            onClick={() => void playerEngine.togglePlayPause()}
            className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 text-white flex items-center justify-center shadow-[0_0_24px_rgba(59,130,246,0.7)] hover:scale-105 active:scale-95 transition-all cursor-pointer border-0"
          >
            <PlayPauseIcon status={player.status} />
          </button>
          <button
            type="button"
            aria-label={t("player.next_track") || "Siguiente pista"}
            onClick={() => void playerEngine.skipNext()}
            className="w-9 h-9 rounded-full flex items-center justify-center text-white/85 hover:bg-blue-500/20 cursor-pointer border-0 bg-transparent transition-colors"
          >
            <SkipNext size={21} weight="Bold" />
          </button>
          <button
            type="button"
            onClick={handleToggleRepeat}
            aria-label={t(`player.repeat_${player.repeat}`) || "Repetir"}
            className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer border-0 transition-colors ${
              player.repeat !== "off" ? "bg-blue-500/35 text-blue-200" : "bg-transparent text-blue-200/50 hover:text-white"
            }`}
          >
            {player.repeat === "one" ? <RepeatOne size={16} /> : <Repeat size={16} />}
          </button>
        </div>

        {/* Próximas en cola — Altura fija y estable sin saltos de layout */}
        <div className="w-full rounded-[16px] bg-[#0c1833]/80 border border-blue-400/20 p-2.5 shadow-md">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-300/80">Próximas misiones</span>
            <span className="text-[9px] text-blue-400/50 font-medium">Cosmos Queue</span>
          </div>
          <div className="flex flex-col gap-1 min-h-[52px] justify-center">
            {upcomingTracks.length > 0 ? (
              upcomingTracks.slice(0, 2).map((nt) => (
                <button
                  key={`cosmos-nt-${nt.id}`}
                  type="button"
                  onClick={() => void playerEngine.playTrack(nt, player.queue)}
                  className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-blue-500/15 transition-colors cursor-pointer border-0 bg-transparent text-left"
                >
                  <div className="relative w-6 h-6 rounded-md overflow-hidden shrink-0 bg-blue-950/60 border border-blue-400/20">
                    {nt.coverUrl && <CoverImage src={nt.coverUrl} alt={nt.title} fill sizes="24px" className="object-cover" />}
                  </div>
                  <span className="text-[11px] font-semibold text-white truncate flex-1">{nt.title}</span>
                  <span className="text-[9px] text-blue-300/70 font-mono shrink-0">▶</span>
                </button>
              ))
            ) : (
              <div className="text-center py-2 text-blue-300/40 text-[11px]">Cola de misiones vacía</div>
            )}
          </div>
        </div>

        {/* Footer: Volume + Zen */}
        <div className="w-full flex items-center gap-3 px-3.5 py-1.5 rounded-full bg-[#0c1833]/70 border border-blue-400/20">
          <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-blue-300/60 shrink-0">Vol</span>
          <VolumePicker className="flex-1" size="sm" />
          <button
            type="button"
            onClick={openZenVisualizer}
            className="px-2.5 py-1 rounded-full bg-blue-500/30 hover:bg-blue-500/50 text-blue-200 text-[9px] font-extrabold flex items-center gap-1 cursor-pointer border border-blue-400/30 shrink-0 transition-colors"
          >
            <WaveLine size={10} /> Zen
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4. NEO TOKYO — Helios Investments Dark Luxury Portfolio Style
  //    Inspiración: Helios Investments — total holding destacado, watchlist con tabs
  //    "Most Played/New/Fav", portfolio grid 2x2, performance chart
  // =========================================================================
  if (themeId === "neo-tokyo") {
    const posPercent = player.durationMs > 0
      ? Math.round((player.positionMs / player.durationMs) * 100)
      : 0;

    return (
      <div className="spoplayer-player-shell flex flex-col w-full max-w-[420px] px-3 select-none gap-2">

        {/* Neo Tokyo ambient overlays — fixed behind player */}
        <div className="pointer-events-none" style={{ position: "fixed", inset: 0, overflow: "hidden", zIndex: 0 }}>
          {/* Vertical rain light lines */}
          {[
            { left: "10%", height: "30%", top: "5%",  dur: "5.0s", delay: "0s"   },
            { left: "28%", height: "22%", top: "15%", dur: "4.2s", delay: "1.3s" },
            { left: "55%", height: "35%", top: "0%",  dur: "6.5s", delay: "0.6s" },
            { left: "72%", height: "18%", top: "20%", dur: "3.8s", delay: "2.1s" },
            { left: "88%", height: "28%", top: "10%", dur: "5.8s", delay: "0.9s" },
          ].map((r, i) => (
            <div
              key={i}
              className="neotokyo-rain-line"
              style={{
                left: r.left,
                height: r.height,
                top: r.top,
                "--dur": r.dur,
                "--delay": r.delay,
              } as React.CSSProperties}
            />
          ))}

          {/* Raindrops on window glass */}
          {[
            { left: "18%", dur: "3.2s", delay: "0s" },
            { left: "38%", dur: "4.5s", delay: "1.4s" },
            { left: "62%", dur: "3.8s", delay: "0.5s" },
            { left: "82%", dur: "5.0s", delay: "2.2s" },
          ].map((drop, i) => (
            <div
              key={`drop-${i}`}
              className="neotokyo-raindrop"
              style={{
                left: drop.left,
                top: "10%",
                "--dur": drop.dur,
                "--delay": drop.delay,
              } as React.CSSProperties}
            />
          ))}

          {/* Sakura petals */}
          {[
            { left: "15%", size: 8,  dur: "7s",  delay: "0s",   drift: "20px",  rot: "140deg" },
            { left: "35%", size: 6,  dur: "9s",  delay: "2.1s", drift: "-15px", rot: "200deg" },
            { left: "58%", size: 10, dur: "8s",  delay: "0.5s", drift: "25px",  rot: "160deg" },
            { left: "75%", size: 7,  dur: "11s", delay: "3.4s", drift: "-20px", rot: "120deg" },
            { left: "90%", size: 9,  dur: "6s",  delay: "1.7s", drift: "12px",  rot: "180deg" },
          ].map((p, i) => (
            <div
              key={i}
              className="neotokyo-petal"
              style={{
                left: p.left,
                top: "-20px",
                "--dur": p.dur,
                "--delay": p.delay,
                "--drift": p.drift,
                "--rot": p.rot,
              } as React.CSSProperties}
            >
              {/* SVG petal shape */}
              <svg width={p.size} height={p.size * 1.2} viewBox="0 0 10 12" fill="none">
                <ellipse cx="5" cy="6" rx="4" ry="5.5" fill="rgba(229,196,216,0.6)" transform="rotate(-20 5 6)" />
              </svg>
            </div>
          ))}

          {/* Illuminated Sewer Steam Wisps along bottom */}
          {[
            { left: "15%", width: 160, dur: "7s", delay: "0s", color: "rgba(255,113,206,0.16)" },
            { left: "48%", width: 200, dur: "8.5s", delay: "2.4s", color: "rgba(1,205,254,0.14)" },
            { left: "75%", width: 150, dur: "6.5s", delay: "1.1s", color: "rgba(200,155,182,0.16)" },
          ].map((st, idx) => (
            <div
              key={`steam-${idx}`}
              className="neotokyo-steam absolute bottom-0 h-20 rounded-full blur-2xl"
              style={{
                left: st.left,
                width: st.width,
                background: `radial-gradient(circle, ${st.color}, transparent 70%)`,
                "--dur": st.dur,
                "--delay": st.delay,
              } as React.CSSProperties}
            />
          ))}
        </div>

        {/* Floating Holographic LED Ticker Marquee */}
        <div className="spoplayer-ambient-hud w-full overflow-hidden rounded-md bg-[#0e0912]/85 border border-[#01cdfe]/25 py-0.5 px-2">
          <div className="flex whitespace-nowrap w-max neotokyo-ticker text-[7.5px] font-mono tracking-widest text-[#01cdfe]/85">
            <span className="pr-8">
              ◈ SHIBUYA SECTOR 7 // NOW AIRING: {trackTitle.toUpperCase()} — {(trackArtists || "NEO TOKYO").toUpperCase()} // ACID RAIN ADVISORY //
            </span>
            <span className="pr-8">
              ◈ SHIBUYA SECTOR 7 // NOW AIRING: {trackTitle.toUpperCase()} — {(trackArtists || "NEO TOKYO").toUpperCase()} // ACID RAIN ADVISORY //
            </span>
          </div>
        </div>

        {/* Welcome Header — estilo "Welcome, Nadia" con Neón Katakana y Wireframe Toggle */}
        <div className="flex items-center justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="neotokyo-neon-sign-active text-[10px] font-mono tracking-widest text-[#ff71ce] font-extrabold">
                ネオ東京 // 音楽再生中
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#01cdfe] shadow-[0_0_8px_#01cdfe]" />
            </div>
            <h2 className="text-[20px] font-semibold text-white tracking-tight truncate leading-tight mt-0.5" title={trackTitle}>
              {trackTitle}
            </h2>
            <div className="mt-0.5">{renderArtistMeta("hover:text-[#e5c4d8] transition-colors")}</div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 ml-2">
            <button
              type="button"
              onClick={() => setNeoWireframe((w) => !w)}
              title="Alternar Visor Wireframe Matrix"
              className={`px-2 py-1.5 rounded-full text-[8.5px] font-mono font-bold border cursor-pointer transition-all ${
                neoWireframe
                  ? "bg-[#01cdfe]/25 border-[#01cdfe] text-[#01cdfe] shadow-[0_0_10px_rgba(1,205,254,0.4)]"
                  : "bg-white/[0.04] border-white/15 text-white/60 hover:border-[#01cdfe]/50 hover:text-[#01cdfe]"
              }`}
            >
              {neoWireframe ? "MESH:ON" : "GRID"}
            </button>
            <button
              type="button"
              aria-label={isLiked ? t("common.unlike") : t("common.like")}
              onClick={handleLikeToggle}
              className={`px-2.5 py-1.5 rounded-full text-[10px] font-semibold border flex items-center gap-1 cursor-pointer transition-all ${
                isLiked
                  ? "bg-[#c89bb6]/25 border-[#c89bb6]/60 text-[#f5e6ef]"
                  : "bg-white/[0.04] border-white/15 text-white/70 hover:border-[#c89bb6]/40"
              }`}
            >
              {renderLikeIcon(12)} {isLiked ? "Guardada" : "Guardar"}
            </button>
          </div>
        </div>

        {/* Total Holding Card — CRT Turn-Off Collapse + Wireframe Scanner Mode */}
        <div
          className={`w-full rounded-[16px] bg-[#120e14]/90 border p-3 flex items-center justify-between gap-3 transition-colors ${
            neoWireframe ? "border-[#01cdfe]/60 neotokyo-wireframe-grid" : "border-[#e5c4d8]/20"
          } ${neoCrtCollapse ? "neotokyo-crt-collapse" : ""} ${isTrackChoreoActive ? "neotokyo-choreo-glitch" : ""}`}
        >
          <div className="min-w-0">
            <div className="text-[9px] font-mono uppercase tracking-wider text-white/45">
              {neoWireframe
                ? `[STREAM // ${(player.audioQuality || "hifi").toUpperCase()} · ${player.playbackRate.toFixed(2)}x]`
                : "Reproducción total"}
            </div>
            <div className={`text-[28px] font-bold leading-none mt-0.5 ${neoWireframe ? "text-[#01cdfe] font-mono" : "text-white"}`}>
              {fmtTime(player.durationMs)}
            </div>
            <div className={`text-[10px] mt-0.5 truncate ${neoWireframe ? "text-emerald-400 font-mono" : "text-[#c89bb6]"}`}>
              {neoWireframe
                ? `${fmtTime(player.positionMs)} (${posPercent}%) · 3D:${player.spatialAudioEnabled ? "ON" : "OFF"} · REV:${player.isReverbEnabled ? "ON" : "OFF"}`
                : `${fmtTime(player.positionMs)} transcurridos · ${posPercent}%`}
            </div>
          </div>

          {/* Cover embed con aura holográfica o visor Wireframe */}
          <div className={`relative w-[72px] h-[72px] rounded-[14px] overflow-hidden border shrink-0 bg-[#1a0f1c] shadow-[0_0_16px_rgba(255,113,206,0.35),0_0_24px_rgba(1,205,254,0.2)] ${
            neoWireframe ? "border-[#01cdfe]" : "border-[#e5c4d8]/35"
          } ${isPlaying ? "spoplayer-cover-living" : ""}`}>
            {coverUrl ? (
              <CoverImage
                key={coverUrl}
                src={coverUrl}
                alt={trackTitle}
                fill
                sizes="72px"
                priority
                unoptimized
                className={`object-cover transition-all ${!isCoverLoaded ? "animate-pulse" : ""} ${
                  neoWireframe ? "opacity-45 hue-rotate-180 contrast-150 saturate-200" : ""
                }`}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[#c89bb6]/30">
                <MusicNote size={24} />
              </div>
            )}
            {neoWireframe && (
              <div className="absolute inset-0 neotokyo-wireframe-grid flex items-center justify-center pointer-events-none">
                <span className="text-[7px] font-mono font-bold text-[#01cdfe] bg-black/70 px-1 rounded">
                  3D MESH
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Timeline */}
        <TimelineSlider
          positionMs={player.positionMs}
          durationMs={player.durationMs}
          onSeek={(pos) => playerEngine.seek(pos)}
          showTime
          size="md"
          className="w-full"
        />

        {/* Performance Chart line — Cyberpunk Skyline Equalizer + controles */}
        <div className="w-full rounded-[16px] bg-[#120e14]/90 border border-[#e5c4d8]/15 p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[9px] font-mono uppercase tracking-wider text-white/40">Skyline Audio // EQ</span>
            <div className="flex gap-1">
              {["1D","1W","1M"].map((l) => (
                <span key={l} className="px-1.5 py-0.5 rounded text-[8px] font-bold text-white/40 border border-white/10 cursor-pointer hover:border-[#c89bb6]/40 hover:text-[#c89bb6]">{l}</span>
              ))}
            </div>
          </div>

          {/* Cyberpunk Skyscraper Skyline Equalizer */}
          <div className="flex items-end justify-between gap-1 h-9 mb-2 px-1">
            {[
              { w: "12%", h: "65%", windows: 4 },
              { w: "10%", h: "90%", windows: 6 },
              { w: "14%", h: "50%", windows: 3 },
              { w: "16%", h: "100%", windows: 7 },
              { w: "12%", h: "75%", windows: 5 },
              { w: "15%", h: "85%", windows: 6 },
              { w: "11%", h: "60%", windows: 4 },
            ].map((bldg, bIdx) => {
              const played = player.durationMs > 0 && (bIdx / 7) < (player.positionMs / player.durationMs);
              return (
                <div
                  key={bIdx}
                  className={`relative rounded-t-xs flex flex-col justify-end p-0.5 transition-all ${
                    played ? "bg-[#251728] border-t-2 border-[#ff71ce]" : "bg-[#160f1b] border-t-2 border-[#01cdfe]/60"
                  }`}
                  style={{ width: bldg.w, height: bldg.h }}
                >
                  <div className="grid grid-cols-2 gap-0.5">
                    {Array.from({ length: bldg.windows }).map((_, wIdx) => (
                      <div
                        key={wIdx}
                        className={`w-full h-1 rounded-xs neotokyo-window-lit ${
                          isPlaying
                            ? (wIdx % 2 === 0 ? "bg-[#ff71ce] shadow-[0_0_4px_#ff71ce]" : "bg-[#01cdfe] shadow-[0_0_4px_#01cdfe]")
                            : "bg-white/10"
                        }`}
                        style={{
                          "--dur": `${1.2 + (wIdx * 0.3)}s`,
                          "--delay": `${(bIdx * 0.2 + wIdx * 0.1)}s`,
                        } as React.CSSProperties}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Transport */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleShuffle}
                aria-label={player.shuffle ? t("player.shuffle_on") : t("player.shuffle_off")}
                className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer border-0 ${
                  player.shuffle ? "bg-[#c89bb6]/25 text-[#f5e6ef]" : "bg-transparent text-white/50 hover:text-white"
                }`}
              >
                <Shuffle size={13} weight="Outline" />
              </button>
              <button
                type="button"
                aria-label={t("player.prev_track") || "Pista anterior"}
                onClick={() => void playerEngine.skipPrevious()}
                className="w-8 h-8 rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/10 text-white flex items-center justify-center cursor-pointer"
              >
                <SkipPrevious size={16} weight="Bold" />
              </button>
              <button
                type="button"
                aria-label={isPlaying ? (t("player.pause") || "Pausar") : (t("player.play") || "Reproducir")}
                onClick={() => void playerEngine.togglePlayPause()}
                className="px-5 h-9 rounded-full bg-[#c89bb6] hover:bg-[#d8b1c8] text-[#120d11] flex items-center justify-center shadow-[0_0_20px_rgba(200,155,182,0.4)] cursor-pointer border-0"
              >
                <PlayPauseIcon status={player.status} />
              </button>
              <button
                type="button"
                aria-label={t("player.next_track") || "Siguiente pista"}
                onClick={() => void playerEngine.skipNext()}
                className="w-8 h-8 rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/10 text-white flex items-center justify-center cursor-pointer"
              >
                <SkipNext size={16} weight="Bold" />
              </button>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleToggleRepeat}
                className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer border-0 ${
                  player.repeat !== "off" ? "bg-[#c89bb6]/25 text-[#f5e6ef]" : "bg-transparent text-white/50 hover:text-white"
                }`}
              >
                {player.repeat === "one" ? <RepeatOne size={13} /> : <Repeat size={13} />}
              </button>
              <button
                type="button"
                onClick={openEqualizer}
                className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer border-0 bg-transparent text-white/50 hover:text-[#c89bb6]"
              >
                <SoundLineLine size={13} />
              </button>
            </div>
          </div>
        </div>

        {/* Watchlist — upcoming tracks con tabs estilo Helios */}
        <div className="w-full rounded-[16px] bg-[#120e14]/90 border border-[#e5c4d8]/15 p-2.5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-semibold text-white/80">Próximas en cola</span>
            <div className="flex gap-1">
              {["Siguientes","Cola"].map((tab, i) => (
                <span
                  key={tab}
                  className={`px-2 py-0.5 rounded-full text-[9px] font-semibold cursor-pointer ${
                    i === 0 ? "bg-[#c89bb6]/25 text-[#f5e6ef] border border-[#c89bb6]/40" : "text-white/40 hover:text-white"
                  }`}
                >
                  {tab}
                </span>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-1">
            {upcomingTracks.length > 0 ? upcomingTracks.slice(0, 2).map((nt) => (
              <button
                key={`neo-nt-${nt.id}`}
                type="button"
                onClick={() => void playerEngine.playTrack(nt, player.queue)}
                className="flex items-center justify-between gap-2 px-1.5 py-1 rounded-lg hover:bg-[#c89bb6]/10 transition-colors cursor-pointer bg-transparent border-0 text-left"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div className="relative w-7 h-7 rounded-lg overflow-hidden shrink-0 bg-[#1a0f1c]">
                    {nt.coverUrl && <CoverImage src={nt.coverUrl} alt={nt.title} fill sizes="28px" className="object-cover" />}
                  </div>
                  <span className="text-[11px] font-medium text-white truncate">{nt.title}</span>
                </div>
                <span className="text-[10px] text-[#c89bb6] shrink-0 truncate max-w-[100px]">{nt.artists}</span>
              </button>
            )) : (
              <span className="text-[10px] text-white/30 text-center py-1">Sin pistas en cola</span>
            )}
          </div>
        </div>

        {/* Volume footer */}
        <div className="flex items-center gap-3 w-full px-3 py-1.5 rounded-full bg-[#1a0f1c]/80 border border-[#e5c4d8]/12">
          <VolumePicker className="flex-1" size="sm" />
          <button
            type="button"
            onClick={openZenVisualizer}
            className="px-2.5 py-1 rounded-full bg-[#c89bb6]/20 text-[#f5e6ef] text-[9px] font-bold flex items-center gap-1 cursor-pointer border border-[#c89bb6]/30 shrink-0"
          >
            <WaveLine size={10} /> Zen
          </button>
        </div>

        {/* Wet Shinjuku Asphalt Puddle Reflection */}
        <div className="neotokyo-puddle-reflect pointer-events-none w-full h-5 rounded-b-xl overflow-hidden flex items-center justify-around blur-[2px] select-none -mt-1">
          <div className="w-1/3 h-1.5 rounded-full bg-[#ff71ce]/45" />
          <div className="w-1/4 h-1.5 rounded-full bg-[#01cdfe]/45" />
          <div className="w-1/5 h-1.5 rounded-full bg-[#c89bb6]/45" />
        </div>
      </div>
    );
  }

  // =========================================================================
  // 5. NOCTURNE VINYL — Orange Fintech Warm Studio & Hi-Fi Analogue
  // =========================================================================
  if (themeId === "nocturne-vinyl") {
    const vinylTrackIdx = player.currentIndex >= 0 ? player.currentIndex + 1 : 1;
    const baseSpinSeconds = vinylRpm === "45" ? 13.3 : 18;
    const adjustedSpinSeconds = (baseSpinSeconds / (1 + vinylPitch / 100)).toFixed(2);

    return (
      <div className="spoplayer-player-shell flex flex-col items-center justify-center w-full max-w-[420px] px-3 select-none gap-2">

      {/* Warm grain noise overlay — fixed behind player */}
      <div className="vinyl-grain-overlay" style={{ position: "fixed", inset: 0, borderRadius: 0, zIndex: 0 }} />
      {/* Warm vignette glow at the edges */}
      <div className="vinyl-vignette" style={{ position: "fixed", inset: 0, borderRadius: 0, zIndex: 0 }} />

      {/* Turntable + Sleeve Jacket + Total Balance side by side */}
      <div className="w-full flex items-center gap-3">
        {/* Turntable compacto con funda deslizable, strobe y dust FX */}
        <div className="relative flex items-center shrink-0">
          {/* Album Cardboard Sleeve Jacket Edge */}
          <div
            title="Album Jacket"
            className="w-[18px] h-[112px] rounded-l-md bg-gradient-to-b from-[#2b1f17] via-[#1f1610] to-[#17100b] border border-r-0 border-[#d4a373]/30 shadow-md -mr-2.5 z-0 flex flex-col justify-between py-2 items-center pointer-events-none"
          >
            <span className="w-0.5 h-8 rounded-full bg-[#d4a373]/25" />
            <span className="text-[5px] font-mono text-[#d4a373]/60 -rotate-90 tracking-widest">LP</span>
          </div>

          <div
            key={`vinyl-disc-${track?.id ?? "empty"}`}
            className="vinyl-disc-slide relative z-10 w-[128px] h-[128px] shrink-0 flex items-center justify-center rounded-full bg-[#0e0c0a] border border-[#d4a373]/35 shadow-[0_8px_30px_rgba(0,0,0,0.9),inset_0_0_15px_rgba(212,163,115,0.15)]"
          >
            {/* Strobe timing beacon */}
            <div className="absolute top-2 left-2 z-10 flex items-center gap-1 pointer-events-none">
              <span className={`w-1.5 h-1.5 rounded-full bg-orange-400 ${isPlaying ? "vinyl-strobe-dot" : "opacity-30"}`} />
              <span className="text-[6px] font-mono text-orange-300/60 uppercase">Strobe</span>
            </div>
            <div className="absolute inset-1 rounded-full border-[3px] border-white/[0.05] pointer-events-none" />
            {/* Vinyl groove concentric overlay */}
            <div className="vinyl-groove-overlay" style={{ inset: 2 }} />
            {/* Optional Vintage Dust / Micro-wear Overlay */}
            {(vinylDustFx || !isPlaying) && (
              <div
                className="absolute inset-2 rounded-full vinyl-dust-overlay pointer-events-none z-10"
                style={{ opacity: vinylDustFx ? 0.55 : 0.18 }}
              />
            )}
            <div
              className="relative w-full h-full rounded-full flex items-center justify-center"
              style={{
                background: "radial-gradient(circle at 50% 50%, #171719 0%, #0d0d0f 38%, #1f1f23 39%, #0d0d0f 40%, #1a1a1e 54%, #0a0a0c 55%, #18181c 70%, #0c0c0e 71%, #151518 88%, #08080a 89%)",
                animation: `spin ${adjustedSpinSeconds}s linear infinite`,
                animationPlayState: isPlaying ? "running" : "paused",
              }}
            >
              <div className="relative vinyl-cover-shimmer w-16 h-16 rounded-full overflow-hidden p-0.5 bg-[#171412] border-2 border-orange-500/50">
                <div className="relative w-full h-full rounded-full overflow-hidden">
                  {coverUrl ? (
                    <CoverImage
                      key={coverUrl}
                      src={coverUrl}
                      alt={trackTitle}
                      fill
                      sizes="64px"
                      priority
                      unoptimized
                      className={`w-full h-full object-cover ${!isCoverLoaded ? "animate-pulse" : ""}`}
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-black/60 text-white/30">
                      <MusicNote size={22} />
                    </div>
                  )}
                </div>
                <div className="absolute inset-0 m-auto w-4 h-4 rounded-full bg-gradient-to-tr from-[#9c8e82] via-orange-400 to-[#fed7aa] shadow-inner flex items-center justify-center pointer-events-none">
                  <div className="w-2 h-2 rounded-full bg-[#0e0e10] shadow-inner" />
                </div>
              </div>
            </div>
            <TurntableTonearm isPlaying={isPlaying && !isTrackChoreoActive} />
          </div>
        </div>

        {/* Total Balance info — estilo Fintech / Analogue Hi-Fi + Audiophile Gold Seal */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[9px] font-mono uppercase tracking-widest text-[#d4a373] font-bold truncate">
              SIDE A · № {String(vinylTrackIdx).padStart(2, "0")}
            </span>
            <button
              type="button"
              onClick={() => openEqualizer()}
              title="180g Virgin Vinyl · Abrir Ecualizador y audio"
              className="vinyl-gold-seal px-1.5 py-0.5 rounded-sm text-[6.5px] font-mono font-extrabold text-[#1a1106] uppercase tracking-wider shrink-0 hover:brightness-110 active:scale-95 transition-all cursor-pointer border-0"
            >
              180g DMM
            </button>
          </div>
          <h2
            className="text-[20px] font-bold text-[#fff7ed] leading-tight truncate mt-0.5 font-serif"
            title={trackTitle}
          >
            {trackTitle}
          </h2>
          <div className="mt-0.5">{renderArtistMeta("hover:text-orange-400 transition-colors")}</div>

          {/* Balance-style stats + Dust FX micro toggle */}
          <div className="mt-2 flex items-end justify-between gap-2">
            <div className="flex gap-2">
              <div>
                <div className="text-[18px] font-bold text-white leading-none">{fmtTime(player.positionMs)}</div>
                <div className="text-[8px] text-orange-300/60 uppercase tracking-wider">Transcurrido</div>
              </div>
              <div className="w-px bg-white/10 self-stretch mx-0.5" />
              <div>
                <div className="text-[18px] font-bold text-orange-400/80 leading-none">{fmtTime(player.durationMs)}</div>
                <div className="text-[8px] text-orange-300/60 uppercase tracking-wider">Total</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setVinylDustFx((prev) => {
                  const next = !prev;
                  setVinylDustFxEnabled(next);
                  return next;
                });
              }}
              aria-pressed={vinylDustFx}
              title="Alternar filtro analógico cálido estilo vinilo (Dust FX)"
              className={`px-1.5 py-0.5 rounded text-[7px] font-mono uppercase border cursor-pointer transition-colors ${
                vinylDustFx
                  ? "bg-orange-500/30 border-orange-400/70 text-orange-200"
                  : "bg-white/5 border-white/10 text-orange-200/45 hover:text-orange-200"
              }`}
            >
              Dust FX
            </button>
          </div>
        </div>
      </div>

      {/* Timeline */}
      <div className="w-full">
        <TimelineSlider
          positionMs={player.positionMs}
          durationMs={player.durationMs}
          onSeek={(pos) => playerEngine.seek(pos)}
          showTime
          size="md"
          className="w-full"
        />
      </div>

      {/* Vintage Stereo VU Meters + Pitch / RPM Deck Module */}
      <div className="spoplayer-ambient-hud w-full grid grid-cols-[1fr_auto] gap-2">
        {/* Vintage Stereo Analogue VU Meters */}
        <div className="rounded-[16px] bg-[#18120e]/95 border border-[#d4a373]/30 p-2 shadow-[inset_0_1px_2px_rgba(255,255,255,0.06)]">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[8px] font-mono uppercase tracking-wider text-orange-300/80 flex items-center gap-1.5">
              <span className={`w-1.5 h-1.5 rounded-full ${isPlaying ? "bg-orange-500 shadow-[0_0_6px_rgba(249,115,22,0.8)]" : "bg-orange-950"}`} />
              VU MASTER · STEREO
            </span>
            <div className="flex gap-0.5">
              {["-20dB", "0dB", "+3dB"].map((l) => (
                <span key={l} className="px-1 py-0.2 rounded text-[7px] font-mono text-orange-300/50">{l}</span>
              ))}
            </div>
          </div>
          {/* Dual Analogue VU Meters */}
          <div className="grid grid-cols-2 gap-1.5 h-11">
            {/* Left Channel VU */}
            <div className="relative rounded-md bg-[#221711] border border-orange-500/20 overflow-hidden flex flex-col justify-between p-1 shadow-inner">
              <div className="flex justify-between items-center px-1 text-[6px] font-mono text-orange-200/50">
                <span>-20</span>
                <span>-5</span>
                <span>0</span>
                <span className="text-red-400 font-bold">+3</span>
              </div>
              <div className="relative w-full h-5 overflow-hidden flex items-end justify-center">
                <svg viewBox="0 0 100 40" className="w-full h-full absolute inset-0">
                  <path d="M 15 35 A 40 40 0 0 1 70 12" fill="none" stroke="rgba(251,146,60,0.3)" strokeWidth="1.5" strokeDasharray="1 3" />
                  <path d="M 70 12 A 40 40 0 0 1 88 22" fill="none" stroke="rgba(239,68,68,0.7)" strokeWidth="2" />
                </svg>
                <div
                  className={`w-0.5 h-6 bg-gradient-to-t from-orange-600 via-orange-300 to-white shadow-[0_0_4px_rgba(251,146,60,0.8)] ${
                    isPlaying ? "vu-meter-needle-l" : "vu-meter-needle-idle"
                  }`}
                />
              </div>
              <span className="text-[6px] font-bold text-center text-orange-300/50 font-mono">CH · LEFT</span>
            </div>
            {/* Right Channel VU */}
            <div className="relative rounded-md bg-[#221711] border border-orange-500/20 overflow-hidden flex flex-col justify-between p-1 shadow-inner">
              <div className="flex justify-between items-center px-1 text-[6px] font-mono text-orange-200/50">
                <span>-20</span>
                <span>-5</span>
                <span>0</span>
                <span className="text-red-400 font-bold">+3</span>
              </div>
              <div className="relative w-full h-5 overflow-hidden flex items-end justify-center">
                <svg viewBox="0 0 100 40" className="w-full h-full absolute inset-0">
                  <path d="M 15 35 A 40 40 0 0 1 70 12" fill="none" stroke="rgba(251,146,60,0.3)" strokeWidth="1.5" strokeDasharray="1 3" />
                  <path d="M 70 12 A 40 40 0 0 1 88 22" fill="none" stroke="rgba(239,68,68,0.7)" strokeWidth="2" />
                </svg>
                <div
                  className={`w-0.5 h-6 bg-gradient-to-t from-orange-600 via-orange-300 to-white shadow-[0_0_4px_rgba(251,146,60,0.8)] ${
                    isPlaying ? "vu-meter-needle-r" : "vu-meter-needle-idle"
                  }`}
                />
              </div>
              <span className="text-[6px] font-bold text-center text-orange-300/50 font-mono">CH · RIGHT</span>
            </div>
          </div>
        </div>

        {/* Technics Deck Control: RPM Toggle Lever + Vari-Speed Pitch ±8% */}
        <div className="rounded-[16px] bg-[#18120e]/95 border border-[#d4a373]/30 p-2 flex items-center gap-2 min-w-[116px] shadow-[inset_0_1px_2px_rgba(255,255,255,0.06)]">
          {/* Metallic RPM Toggle Switch */}
          <div className="flex flex-col items-center justify-between h-full gap-1">
            <span className="text-[6.5px] font-mono uppercase tracking-wider text-[#d4a373]">Speed</span>
            <button
              type="button"
              onClick={() => {
                const nextRpm = vinylRpm === "33" ? "45" : "33";
                setVinylRpm(nextRpm);
                applyVinylSpeed(nextRpm, vinylPitch);
              }}
              title="Palanca metálica 33⅓ (1.0x) / 45 RPM (1.35x)"
              className="relative w-6 h-8 rounded-md bg-[#0e0b09] border border-[#d4a373]/40 flex flex-col items-center justify-center p-0.5 cursor-pointer shadow-inner"
            >
              <span
                className={`w-3.5 h-3.5 rounded-full bg-gradient-to-br from-[#fef3c7] via-[#d4a373] to-[#78350f] border border-white/30 shadow transition-transform duration-200 ${
                  vinylRpm === "45" ? "-translate-y-1.5" : "translate-y-1.5"
                }`}
              />
            </button>
            <span className="text-[7px] font-mono font-bold text-orange-300/90">
              {vinylRpm === "45" ? "45 RPM" : "33⅓"}
            </span>
          </div>

          <div className="w-px h-12 bg-white/10" />

          {/* Pitch Vari-Speed ±8% Slider */}
          <div className="flex flex-col items-center justify-between h-full">
            <div className="flex items-center gap-1">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  vinylPitch === 0 ? "bg-emerald-400 shadow-[0_0_5px_#34d399]" : "bg-emerald-950"
                }`}
                title="Quartz Lock (0%)"
              />
              <span className="text-[6.5px] font-mono text-orange-200/75">
                {vinylPitch > 0 ? `+${vinylPitch}%` : `${vinylPitch}%`}
              </span>
            </div>
            <div className="relative flex items-center gap-1 my-0.5">
              <div className="flex flex-col justify-between h-8 text-[5px] font-mono text-orange-300/45 leading-none">
                <span>+8</span>
                <span>0</span>
                <span>-8</span>
              </div>
              <input
                type="range"
                min={-8}
                max={8}
                step={1}
                value={vinylPitch}
                onChange={(e) => {
                  const nextPitch = Number(e.target.value);
                  setVinylPitch(nextPitch);
                  applyVinylSpeed(vinylRpm, nextPitch);
                }}
                aria-label="Pitch Vari-Speed"
                className="w-8 h-1.5 accent-orange-400 cursor-pointer -rotate-90 origin-center"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setVinylRpm("33");
                setVinylPitch(0);
                playerEngine.resetSpeedAndPitch();
              }}
              title="Restablecer velocidad 33⅓ RPM y pitch a 0%"
              className="text-[6px] font-mono uppercase text-[#d4a373]/70 hover:text-[#d4a373] cursor-pointer bg-transparent border-0 p-0"
            >
              Pitch
            </button>
          </div>
        </div>
      </div>

      {/* Controls bar — asimétrico, naranja a la izquierda */}
      <div className="w-full px-3 py-2 rounded-2xl bg-[#18120e]/95 border border-orange-500/25 flex items-center justify-between gap-2 shadow-lg">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={isPlaying ? (t("player.pause") || "Pausar") : (t("player.play") || "Reproducir")}
            onClick={() => void playerEngine.togglePlayPause()}
            className="w-11 h-11 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 text-white flex items-center justify-center shadow-[0_0_20px_rgba(234,88,12,0.5)] hover:scale-105 active:scale-95 transition-all cursor-pointer border-0"
          >
            <PlayPauseIcon status={player.status} />
          </button>
          <button
            type="button"
            aria-label={t("player.prev_track") || "Pista anterior"}
            onClick={() => void playerEngine.skipPrevious()}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-orange-100/80 hover:text-white hover:bg-orange-500/15 cursor-pointer border-0 bg-transparent"
          >
            <SkipPrevious size={20} weight="Bold" />
          </button>
          <button
            type="button"
            aria-label={t("player.next_track") || "Siguiente pista"}
            onClick={() => void playerEngine.skipNext()}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-orange-100/80 hover:text-white hover:bg-orange-500/15 cursor-pointer border-0 bg-transparent"
          >
            <SkipNext size={20} weight="Bold" />
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label={isLiked ? t("common.unlike") : t("common.like")}
            onClick={handleLikeToggle}
            className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer border-0 ${
              isLiked ? "bg-orange-500/25 text-orange-400" : "bg-transparent text-white/55 hover:text-white"
            }`}
          >
            {renderLikeIcon(16)}
          </button>
          <button
            type="button"
            onClick={handleToggleShuffle}
            aria-label={player.shuffle ? t("player.shuffle_on") : t("player.shuffle_off")}
            className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer border-0 ${
              player.shuffle ? "bg-orange-500/25 text-orange-300" : "bg-transparent text-white/50 hover:text-white"
            }`}
          >
            <Shuffle size={16} weight="Outline" />
          </button>
          <button
            type="button"
            onClick={handleToggleRepeat}
            aria-label={t(`player.repeat_${player.repeat}`) || "Repetir"}
            className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer border-0 ${
              player.repeat !== "off" ? "bg-orange-500/25 text-orange-300" : "bg-transparent text-white/50 hover:text-white"
            }`}
          >
            {player.repeat === "one" ? <RepeatOne size={16} /> : <Repeat size={16} />}
          </button>
          <button
            type="button"
            onClick={openEqualizer}
            title="Ecualizador Analógico"
            className="w-8 h-8 rounded-lg flex items-center justify-center bg-transparent text-white/55 hover:text-orange-300 cursor-pointer border-0"
          >
            <SoundLineLine size={16} />
          </button>
        </div>
      </div>

      {/* Recent Transactions — recent / upcoming tracks */}
      {upcomingTracks.length > 0 && (
        <div className="w-full rounded-[16px] bg-[#18120e]/90 border border-orange-500/18 p-2.5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-semibold text-orange-200/80">Recent Tracks</span>
            <button
              type="button"
              onClick={() => {
                onClose?.();
                window.dispatchEvent(new CustomEvent("spoplayer:open-queue"));
              }}
              title="Ver toda la cola de reproducción"
              className="text-[9px] text-orange-300/60 hover:text-orange-300 cursor-pointer bg-transparent border-0 p-0"
            >
              View All
            </button>
          </div>
          <div className="flex flex-col gap-1">
            {upcomingTracks.slice(0, 2).map((nt) => (
              <button
                key={`vinyl-nt-${nt.id}`}
                type="button"
                onClick={() => void playerEngine.playTrack(nt, player.queue)}
                className="flex items-center gap-2.5 px-1.5 py-1 rounded-lg hover:bg-orange-500/10 transition-colors cursor-pointer border-0 bg-transparent text-left"
              >
                <div className="relative w-7 h-7 rounded-full overflow-hidden shrink-0 bg-[#201810] border border-orange-500/25">
                  {nt.coverUrl && <CoverImage src={nt.coverUrl} alt={nt.title} fill sizes="28px" className="object-cover" />}
                </div>
                <span className="flex-1 text-[11px] font-medium text-white truncate">{nt.title}</span>
                <span className="text-[10px] text-orange-400 font-mono shrink-0">▶</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Volume + tube label footer */}
      <div className="mt-1 flex items-center justify-between w-full max-w-[300px] gap-3">
        <span className="text-[9px] font-mono uppercase tracking-wider text-orange-300/70 shrink-0">
          12AX7 Tube
        </span>
        <VolumePicker className="flex-1" size="sm" />
      </div>
    </div>
    );
  }

  // =========================================================================
  // 6. DEFAULT (Verde Esmeralda) & CUSTOM WALLPAPER — Limpio, accesible y ligero
  //    Cero shaders/animaciones pesadas, controles amplios, máximo contraste visual.
  // =========================================================================
  return (
    <div className="spoplayer-player-shell flex flex-col items-center justify-center w-full max-w-[400px] px-4 select-none gap-3.5">
      {/* Hero album artwork with smooth crossfade on track change */}
      <div className="relative w-[220px] h-[220px] rounded-2xl overflow-hidden bg-[#14191c] border border-[var(--accent-primary,#00f59b)]/25 shadow-[0_14px_34px_rgba(0,0,0,0.45)]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={track?.id ?? (coverUrl || "empty")}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.02 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full h-full"
          >
            {coverUrl ? (
              <CoverImage
                src={coverUrl}
                alt={trackTitle}
                fill
                sizes="220px"
                priority
                className="object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[var(--accent-primary,#00f59b)]/60">
                <MusicNote size={52} />
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Track Title + Artists + Clear Like Button */}
      <div className="w-full flex items-center justify-between gap-3 px-1">
        <div className="min-w-0 flex-1">
          <h2 className="text-[19px] font-bold text-[#f4f7f5] truncate m-0 leading-snug">
            {trackTitle}
          </h2>
          <div className="mt-0.5 text-[13px] text-[#a9b6b3]">
            {renderArtistMeta("hover:text-[var(--accent-primary,#00f59b)] transition-colors")}
          </div>
        </div>

        <button
          type="button"
          onClick={handleLikeToggle}
          aria-label={isLiked ? t("common.unlike") || "Quitar de favoritos" : t("common.like") || "Guardar en favoritos"}
          title={isLiked ? "Quitar de favoritos" : "Guardar en favoritos"}
          className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 border transition-colors cursor-pointer ${
            isLiked
              ? "bg-[var(--accent-primary,#00f59b)]/15 border-[var(--accent-primary,#00f59b)]/45 text-[var(--accent-primary,#00f59b)]"
              : "bg-[#14191c] border-white/[0.1] text-white/70 hover:text-white hover:border-white/25"
          }`}
        >
          {renderLikeIcon(19)}
        </button>
      </div>

      {/* Clear Progress Bar */}
      <div className="w-full px-1">
        <TimelineSlider
          positionMs={player.positionMs}
          durationMs={player.durationMs}
          onSeek={(pos) => playerEngine.seek(pos)}
          showTime
          size="md"
          className="w-full"
        />
      </div>

      {/* Clear, Accessible Primary Transport Bar */}
      <div className="w-full rounded-2xl bg-[#14191c] border border-white/[0.08] px-4 py-2.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleToggleShuffle}
          aria-label={player.shuffle ? t("player.shuffle_on") : t("player.shuffle_off")}
          title={player.shuffle ? "Aleatorio activado" : "Activar aleatorio"}
          className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-colors cursor-pointer ${
            player.shuffle
              ? "bg-[var(--accent-primary,#00f59b)]/15 border-[var(--accent-primary,#00f59b)]/40 text-[var(--accent-primary,#00f59b)]"
              : "bg-transparent border-transparent text-white/65 hover:text-white hover:bg-white/[0.06]"
          }`}
        >
          <Shuffle size={18} weight="Outline" />
        </button>

        <button
          type="button"
          onClick={() => void playerEngine.skipPrevious()}
          aria-label={t("player.prev_track") || "Pista anterior"}
          title="Canción anterior"
          className="w-10 h-10 rounded-xl flex items-center justify-center bg-transparent border-0 text-white/85 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
        >
          <SkipPrevious size={22} weight="Bold" />
        </button>

        <button
          type="button"
          onClick={() => void playerEngine.togglePlayPause()}
          aria-label={isPlaying ? t("player.pause") || "Pausar" : t("player.play") || "Reproducir"}
          title={isPlaying ? "Pausar" : "Reproducir"}
          className="w-12 h-12 rounded-full bg-[var(--accent-primary,#00f59b)] text-[var(--btn-primary-text,#05120a)] flex items-center justify-center border-0 cursor-pointer hover:brightness-110 active:scale-95 transition-transform shadow-md"
        >
          <PlayPauseIcon status={player.status} />
        </button>

        <button
          type="button"
          onClick={() => void playerEngine.skipNext()}
          aria-label={t("player.next_track") || "Siguiente pista"}
          title="Siguiente canción"
          className="w-10 h-10 rounded-xl flex items-center justify-center bg-transparent border-0 text-white/85 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
        >
          <SkipNext size={22} weight="Bold" />
        </button>

        <button
          type="button"
          onClick={handleToggleRepeat}
          aria-label={t(`player.repeat_${player.repeat}`) || "Repetir"}
          title="Modo de repetición"
          className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-colors cursor-pointer ${
            player.repeat !== "off"
              ? "bg-[var(--accent-primary,#00f59b)]/15 border-[var(--accent-primary,#00f59b)]/40 text-[var(--accent-primary,#00f59b)]"
              : "bg-transparent border-transparent text-white/65 hover:text-white hover:bg-white/[0.06]"
          }`}
        >
          {player.repeat === "one" ? <RepeatOne size={18} /> : <Repeat size={18} />}
        </button>
      </div>

      {/* Secondary Row: Equalizer + Volume */}
      <div className="w-full flex items-center justify-between gap-3 px-1">
        <button
          type="button"
          onClick={openEqualizer}
          title="Abrir Ecualizador"
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#14191c] hover:bg-[#1a2125] border border-white/[0.09] text-[12px] font-medium text-white/85 hover:text-[var(--accent-primary,#00f59b)] transition-colors cursor-pointer shrink-0"
        >
          <SoundLineLine size={15} />
          <span>Ecualizador</span>
        </button>

        <VolumePicker className="flex-1 max-w-[200px]" size="sm" />
      </div>

      {/* Simple Up Next Preview */}
      {upcomingTracks.length > 0 && (
        <div className="w-full rounded-xl bg-[#14191c] border border-white/[0.07] p-2.5">
          <div className="text-[11px] font-semibold text-white/60 px-1 mb-1.5">
            A continuación
          </div>
          <div className="flex flex-col gap-1">
            {upcomingTracks.slice(0, 2).map((nt) => (
              <button
                key={`default-nt-${nt.id}`}
                type="button"
                onClick={() => void playerEngine.playTrack(nt, player.queue)}
                className="flex items-center justify-between gap-2.5 px-2 py-1.5 rounded-lg hover:bg-white/[0.06] transition-colors cursor-pointer border-0 bg-transparent text-left"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="relative w-7 h-7 rounded-md overflow-hidden shrink-0 bg-black/40">
                    {nt.coverUrl && (
                      <CoverImage src={nt.coverUrl} alt={nt.title} fill sizes="28px" className="object-cover" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[12px] font-medium text-white truncate">{nt.title}</div>
                    <div className="text-[10.5px] text-white/50 truncate">{nt.artists}</div>
                  </div>
                </div>
                <span className="text-[11px] text-[var(--accent-primary,#00f59b)] font-mono shrink-0">
                  {fmtTime(nt.durationMs || 0)}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default PlayerUiElements;
