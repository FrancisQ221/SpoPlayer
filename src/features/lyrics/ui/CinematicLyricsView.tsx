import { memo, useEffect, useRef, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLyricsStore } from "../store/lyricsStore";
import { usePlayerState } from "@/features/player/hooks/usePlayerState";
import { playerEngine } from "@/features/player";
import type { SyncedLine } from "../engine/lyricsParser";
import {
  useCustomizationStore,
  useEffectiveLayoutId,
  resolveLyricsFontCss,
} from "@/features/settings/store/customizationStore";

interface CinematicLyricsViewProps {
  lines?: SyncedLine[];
}

export const CinematicLyricsView = memo(function CinematicLyricsView({
  lines: propLines,
}: CinematicLyricsViewProps) {
  const storeSyncedLines = useLyricsStore((s) => s.syncedLines);
  const braccatoLyrics = useLyricsStore((s) => s.braccatoLyrics);

  const lines = useMemo(() => {
    if (propLines && propLines.length > 0) return propLines;
    if (storeSyncedLines && storeSyncedLines.length > 0) return storeSyncedLines;
    if (braccatoLyrics && braccatoLyrics.length > 0) {
      return braccatoLyrics.map((b): SyncedLine => ({
        timeMs: b.startTimeMs ?? 0,
        durationMs: b.durationMs,
        text: b.words || "",
        words:
          b.parts && b.parts.length > 0
            ? b.parts.map((p) => ({
                text: p.words,
                timeMs: p.startTimeMs,
                endMs: p.startTimeMs + p.durationMs,
                isBackground: p.isBackground,
              }))
            : [
                {
                  text: b.words || "",
                  timeMs: b.startTimeMs ?? 0,
                  endMs: (b.startTimeMs ?? 0) + (b.durationMs ?? 3000),
                },
              ],
      }));
    }
    return [];
  }, [propLines, storeSyncedLines, braccatoLyrics]);

  const player = usePlayerState();
  const backgroundImage = useCustomizationStore((s) => s.backgroundImage);
  const lyricsFont = useCustomizationStore((s) => s.lyricsFont);
  const lyricsSize = useCustomizationStore((s) => s.lyricsSize);
  const lyricsAlign = useCustomizationStore((s) => s.lyricsAlign);
  const lyricsBlurInactive = useCustomizationStore((s) => s.lyricsBlurInactive);
  const lowPowerVisuals = useCustomizationStore((s) => s.lowPowerVisuals);
  const themeId = useEffectiveLayoutId();
  const lyricsFontCss = resolveLyricsFontCss(lyricsFont, themeId);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const activeLineRef = useRef<HTMLDivElement | null>(null);

  const currentMs = player.positionMs;

  // Determine active line index
  let activeIndex = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].timeMs <= currentMs) {
      activeIndex = i;
    } else {
      break;
    }
  }

  // Smooth scroll to active line
  const scrollToActive = useCallback(() => {
    if (!activeLineRef.current || !containerRef.current) return;
    activeLineRef.current.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, []);

  useEffect(() => {
    scrollToActive();
  }, [activeIndex, scrollToActive]);

  if (!lines || lines.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-text-tertiary text-base">
        No hay letras sincronizadas disponibles
      </div>
    );
  }

  const isDefault = themeId === "default";
  const isInitialD = themeId === "initial-d";
  const isNocturne = themeId === "nocturne-vinyl";
  const isCosmos = themeId === "cosmos";
  const isNebula = themeId === "nebula";
  const isNeoTokyo = themeId === "neo-tokyo";

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full overflow-y-auto no-scrollbar py-32 px-6 flex flex-col gap-5 select-none ${
        isNocturne ? "border-l border-[#d4a373]/20" : ""
      }`}
      style={{ scrollBehavior: "smooth" }}
    >
      {lines.map((line, idx) => {
        const isActive = idx === activeIndex;
        const dist = Math.abs(idx - activeIndex);

        // Visual depth styling based on theme & distance to active line
        const noBlur = isInitialD || lowPowerVisuals || !lyricsBlurInactive;
        let opacity = isInitialD ? 0.35 : isDefault ? 0.44 : 0.28;
        let scale = isDefault || lowPowerVisuals ? 0.99 : 0.93;
        let blur = noBlur ? "blur(0px)" : "blur(1.4px)";

        if (isActive) {
          opacity = 1;
          scale = lowPowerVisuals ? 1 : isInitialD || isDefault ? 1.02 : 1.04;
          blur = "blur(0px)";
        } else if (dist === 1) {
          opacity = isInitialD ? 0.68 : isDefault ? 0.72 : 0.58;
          scale = isDefault || lowPowerVisuals ? 0.99 : 0.96;
          blur = noBlur ? "blur(0px)" : "blur(0.4px)";
        } else if (dist === 2) {
          opacity = isInitialD ? 0.45 : isDefault ? 0.55 : 0.38;
          scale = isDefault || lowPowerVisuals ? 0.99 : 0.94;
          blur = noBlur ? "blur(0px)" : "blur(0.9px)";
        }

        const activeSizeClass =
          lyricsSize === "compact"
            ? "text-lg sm:text-xl"
            : lyricsSize === "large"
              ? "text-3xl sm:text-4xl"
              : "text-2xl sm:text-3xl";

        const inactiveSizeClass =
          lyricsSize === "compact"
            ? "text-base sm:text-lg"
            : lyricsSize === "large"
              ? "text-2xl sm:text-3xl"
              : "text-xl sm:text-2xl";

        const alignCenter = lyricsAlign === "center" || (lyricsAlign === "auto" && isCosmos);
        const alignClass = alignCenter ? "text-center" : "text-left";

        const lineText =
          line.text ||
          (line.words ? line.words.map((w) => w.text).join("") : "");

        const themeClassName = isNocturne
          ? isActive
            ? `${lyricsFont === "auto" ? "font-serif " : ""}font-bold ${activeSizeClass} border-b-2 border-orange-400/70 pb-3 rounded-none`
            : `${lyricsFont === "auto" ? "font-serif " : ""}text-orange-100/75 hover:text-orange-100 font-medium ${inactiveSizeClass}`
          : isCosmos
            ? isActive
              ? `font-bold ${activeSizeClass} tracking-wide`
              : `text-blue-100/70 hover:text-white font-medium ${inactiveSizeClass}`
            : isNebula
              ? isActive
                ? `nebula-aurora-lyrics font-extrabold ${activeSizeClass}`
                : `text-purple-100/70 hover:text-white font-semibold ${inactiveSizeClass}`
              : isInitialD
                ? isActive
                  ? `italic font-black uppercase ${activeSizeClass} bg-white text-[#141416] border-2 border-black rounded-md shadow-[4px_4px_0_#ef4444]`
                  : `italic font-bold uppercase ${inactiveSizeClass} text-zinc-400 hover:text-white rounded-md`
                : isNeoTokyo
                  ? isActive
                    ? `neotokyo-lyric-glitch font-extrabold ${activeSizeClass} border-l-2 border-[#ff71ce] pl-4 rounded-r-xl bg-gradient-to-r from-[#ff71ce]/10 to-transparent`
                    : `text-[#e5c4d8]/65 hover:text-[#f5e6ef] font-semibold ${inactiveSizeClass}`
                  : isActive
                    ? `font-bold ${activeSizeClass} tracking-tight border-l-[3px] border-[var(--accent-primary,#00f59b)] bg-[var(--accent-primary,#00f59b)]/[0.08] pl-4 rounded-xl`
                    : `text-[#9fb0ac] hover:text-[#e6f0ed] font-medium ${inactiveSizeClass}`;

        const activeStyle =
          isActive && !isNebula && !isInitialD
            ? isNocturne
              ? {
                  color: "#ffedd5",
                  textShadow: "0 0 24px rgba(249, 115, 22, 0.60)",
                }
              : isCosmos
                ? {
                    color: "#e0f2fe",
                    textShadow: "0 0 28px rgba(56, 189, 248, 0.85)",
                  }
                : isNeoTokyo
                  ? {
                      color: "#fff0fa",
                      textShadow: "0 0 10px #ff71ce, 0 0 26px rgba(1, 205, 254, 0.8)",
                    }
                  : backgroundImage
                    ? {
                        color: "var(--lyrics-active-color, #f4f7f5)",
                        textShadow: "0 0 20px var(--lyrics-active-glow, rgba(0, 245, 155, 0.35))",
                      }
                    : {
                        color: "#f4f7f5",
                      }
            : undefined;

        return (
          <motion.div
            key={`${line.timeMs}-${idx}`}
            ref={isActive ? activeLineRef : null}
            onClick={() => playerEngine.seek(line.timeMs)}
            animate={
              noBlur
                ? { opacity, scale }
                : { opacity, scale, filter: blur }
            }
            transition={{ duration: lowPowerVisuals ? 0.08 : isInitialD || isDefault ? 0.16 : 0.28, ease: "easeOut" }}
            className={`cursor-pointer transition-colors duration-200 py-2 px-3 rounded-2xl flex items-baseline gap-3 ${alignClass} ${themeClassName}`}
            style={{
              ...activeStyle,
              fontFamily: lyricsFontCss,
            }}
          >
            {isDefault && isActive && !alignCenter && (
              <span className="w-2 h-2 rounded-full bg-[var(--accent-primary,#00f59b)] self-center shrink-0" />
            )}
            {isNocturne && (
              <span className={`text-[11px] font-mono shrink-0 ${isActive ? "text-orange-400 font-bold" : "text-orange-300/35"}`}>
                {String(idx + 1).padStart(2, "0")}
              </span>
            )}
            {isCosmos && isActive && (
              <span className="text-sm text-cyan-300 shrink-0 animate-pulse">✦</span>
            )}
            {isInitialD && isActive && (
              <span className="text-base text-red-600 font-mono shrink-0">▶</span>
            )}
            {isNeoTokyo && isActive && (
              <span className="text-[10px] font-mono text-[#01cdfe] shrink-0 tracking-widest">歌詞 //</span>
            )}
            <span className={`flex-1 ${alignClass}`}>{lineText}</span>
          </motion.div>
        );
      })}
    </div>
  );
});
