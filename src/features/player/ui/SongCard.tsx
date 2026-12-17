import { memo, useEffect, useRef, useState } from "react";
import { More2Fill, RepeatFill, CheckCircleFill } from "@mingcute/react";
import DropdownMenu from "@/shared/ui/DropdownMenu";
import type { DropdownMenuItem } from "@/shared/ui/DropdownMenu";
import { useTranslation } from "@/languages";
import { ArtistLink } from "@/features/artist";
import HighlightedText from "@/shared/ui/HighlightedText";
import ExplicitBadge from "@/shared/ui/ExplicitBadge";
import CoverImage from "@/features/covers/ui/CoverImage";
import { isCoverReady } from "@/features/covers/lib/coverArt";
import type { TrackArtist } from "@/shared/types";

export interface SongCardProps {
  id?: string;
  title: string;
  artists?: string;
  artistId?: string;
  artistList?: TrackArtist[];
  artistsClickable?: boolean;
  coverUrl: string;
  className?: string;
  onPlay?: () => void;
  onDoubleClick?: () => void;
  duration?: string;
  releaseDate?: string;
  explicit?: boolean;
  imageShape?: "square" | "circle";
  trackNumber?: number;
  repostedBy?: string;
  menuItems?: DropdownMenuItem[];
  menuOpen?: boolean;
  onMenuOpenChange?: (open: boolean) => void;
  menuPosition?: { x: number; y: number } | null;
  onContextMenu?: (e: React.MouseEvent) => void;
  onNavigate?: () => void;
  compact?: boolean;
  icon?: React.ReactNode;
  showReorderHandle?: boolean;
  onGrabStart?: (e: React.PointerEvent<HTMLDivElement>) => void;
  /** search query whose matches get marked in the title */
  highlight?: string;
  isDownloaded?: boolean;
  isCurrent?: boolean;
  isPlaying?: boolean;
  selectable?: boolean;
  selected?: boolean;
  onToggleSelect?: (e: React.MouseEvent) => void;
  trackDragData?: {
    id: string;
    title: string;
    artists?: string;
    coverUrl?: string;
    durationMs?: number;
    explicit?: boolean;
  };
}

function SongCard({
  title,
  artists,
  artistId,
  artistList,
  artistsClickable = true,
  coverUrl,
  className,
  onPlay,
  onDoubleClick,
  duration,
  releaseDate,
  explicit = false,
  isDownloaded = false,
  isCurrent = false,
  isPlaying = false,
  selectable = false,
  selected = false,
  onToggleSelect,
  trackDragData,
  imageShape = "square",
  trackNumber,
  repostedBy,
  menuItems,
  menuOpen,
  onMenuOpenChange,
  menuPosition,
  onContextMenu,
  onNavigate,
  compact = false,
  icon,
  showReorderHandle,
  onGrabStart,
  highlight,
}: SongCardProps) {
  const { t } = useTranslation();
  const [imageLoaded, setImageLoaded] = useState(() => isCoverReady(coverUrl));
  const clickTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setImageLoaded(isCoverReady(coverUrl));
  }, [coverUrl]);

  const imageSizeClass = compact ? "h-[40px] w-[40px]" : "h-[48px] w-[48px]";
  const titleSizeClass = compact ? "text-[14px]" : "text-[16px]";
  const artistSizeClass = compact ? "text-[12px]" : "text-[15px]";
  const gapClass = compact ? "gap-[12px]" : "gap-[16px]";
  const paddingClass = compact ? "p-[6px]" : "p-[8px]";

  const handleClick = (e: React.MouseEvent) => {
    if (typeof window !== "undefined" && window.__spoplayerWasDragging) {
      e.stopPropagation();
      e.preventDefault();
      return;
    }
    if (onToggleSelect && (selectable || e.ctrlKey || e.metaKey || e.shiftKey)) {
      e.stopPropagation();
      e.preventDefault();
      onToggleSelect(e);
      return;
    }
    if (!onPlay) return;
    if (!onDoubleClick) {
      onPlay();
      return;
    }

    const detail = (e as React.MouseEvent<HTMLDivElement>).detail;
    if (detail >= 2) {
      if (clickTimerRef.current) {
        clearTimeout(clickTimerRef.current);
        clickTimerRef.current = null;
      }
      onDoubleClick();
      return;
    }

    clickTimerRef.current = setTimeout(() => {
      clickTimerRef.current = null;
      if (typeof window !== "undefined" && window.__spoplayerWasDragging) return;
      onPlay();
    }, 200);
  };

  return (
    <div
      data-current={isCurrent ? "true" : "false"}
      draggable={Boolean(trackDragData && !showReorderHandle)}
      onDragStart={
        trackDragData && !showReorderHandle
          ? (e) => {
              e.dataTransfer.setData("application/x-spoplayer-track", JSON.stringify(trackDragData));
              e.dataTransfer.effectAllowed = "copy";
            }
          : undefined
      }
      className={`spoplayer-track-row group w-full flex items-center justify-between rounded-xl ${paddingClass} outline-none transition-all duration-200 ease-out ${
        selected
          ? "bg-[var(--accent-primary,#00f59b)]/15 border border-[var(--accent-primary,#00f59b)]/50"
          : isCurrent
            ? "bg-[var(--accent-primary,#00f59b)]/[0.09] border border-[var(--accent-primary,#00f59b)]/30 shadow-[0_0_20px_rgba(0,245,155,0.12)]"
            : "border border-transparent"
      } ${
        className ?? ""
      } ${onPlay ? "cursor-pointer" : ""} ${onPlay && !className?.includes("hover:bg-") && !isCurrent && !selected ? "hover:bg-border-alpha-14 hover:border-white/[0.06] hover:translate-x-[2px]" : ""}`}
      onClick={handleClick}
      onPointerDown={(e) => {
        if (clickTimerRef.current) {
          clearTimeout(clickTimerRef.current);
          clickTimerRef.current = null;
        }
        if (e.clientY <= 32) return;
        if (!onGrabStart) return;
        const target = e.target as HTMLElement;
        if (
          target.closest("button") ||
          target.closest("a") ||
          target.closest("[role='menuitem']") ||
          target.closest("[data-prevent-drag]")
        ) {
          return;
        }
        onGrabStart(e);
      }}
      onContextMenu={onContextMenu}
      onKeyDown={(event) => {
        if (!onPlay) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onPlay();
        }
      }}
      role={onPlay ? "button" : undefined}
      tabIndex={onPlay ? 0 : undefined}
    >
      <div className={`flex items-center ${gapClass} min-w-0`}>
        {selectable && onToggleSelect && (
          <button
            type="button"
            data-prevent-drag
            aria-label={selected ? "Quitar de selección" : "Seleccionar pista"}
            onClick={(e) => {
              e.stopPropagation();
              onToggleSelect(e);
            }}
            className={`w-[18px] h-[18px] rounded-[5px] border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
              selected
                ? "bg-[var(--accent-primary,#00f59b)] border-[var(--accent-primary,#00f59b)] text-black"
                : "bg-white/[0.04] border-white/25 hover:border-white/55 text-transparent"
            }`}
          >
            {selected && <span className="text-[11px] font-bold leading-none">✓</span>}
          </button>
        )}
        {trackNumber !== undefined ? (
          <div
            className={`spoplayer-track-index flex ${imageSizeClass} shrink-0 items-center justify-center ${titleSizeClass} ${
              isCurrent ? "text-[var(--accent-primary,#00f59b)] font-semibold" : "text-text-tertiary"
            }`}
            style={{
              fontFamily: "var(--font-inter), sans-serif",
              fontWeight: 400,
            }}
          >
            {isPlaying ? (
              <div className="flex items-end justify-center gap-[2px] h-[14px]" aria-label="Reproduciendo ahora">
                <span className="spoplayer-eq-bar" />
                <span className="spoplayer-eq-bar" />
                <span className="spoplayer-eq-bar" />
                <span className="spoplayer-eq-bar" />
              </div>
            ) : (
              trackNumber
            )}
          </div>
        ) : (
          <div
            draggable={Boolean(trackDragData && showReorderHandle)}
            onDragStart={
              trackDragData && showReorderHandle
                ? (e) => {
                    e.stopPropagation();
                    e.dataTransfer.setData("application/x-spoplayer-track", JSON.stringify(trackDragData));
                    e.dataTransfer.effectAllowed = "copy";
                  }
                : undefined
            }
            className={`relative ${imageSizeClass} shrink-0 overflow-hidden bg-bg-panel flex items-center justify-center ${
              imageShape === "circle" ? "rounded-full" : "rounded-md"
            }`}
          >
            {icon ? (
              icon
            ) : (
              <CoverImage
                key={coverUrl}
                src={coverUrl}
                alt={title}
                fill
                sizes={compact ? "40px" : "48px"}
                placeholder="empty"
                onLoadStart={() => setImageLoaded(isCoverReady(coverUrl))}
                onLoad={() => setImageLoaded(true)}
                className={`object-cover pointer-events-none transition-opacity duration-300 ${
                  imageLoaded ? "opacity-100" : "opacity-0"
                }`}
                draggable={false}
              />
            )}
            {isPlaying && (
              <div className="absolute inset-0 bg-black/45 backdrop-blur-[1px] flex items-end justify-center gap-[2px] pb-[4px] pointer-events-none z-10 transition-opacity duration-200">
                <span className="spoplayer-eq-bar" />
                <span className="spoplayer-eq-bar" />
                <span className="spoplayer-eq-bar" />
                <span className="spoplayer-eq-bar" />
              </div>
            )}
          </div>
        )}

        <div className="min-w-0 flex flex-col gap-[2px]">
          <div className="flex items-center gap-[8px]">
            <h3
              className={`m-0 max-w-[min(52vw,560px)] overflow-hidden text-ellipsis whitespace-nowrap ${titleSizeClass} leading-[1.2] ${
                isCurrent
                  ? "text-[var(--accent-primary,#00f59b)] font-semibold drop-shadow-[0_0_8px_rgba(0,245,155,0.25)]"
                  : "text-text-primary"
              }`}
              style={{
                fontFamily: "var(--font-inter), sans-serif",
                fontWeight: 400,
              }}
            >
              {highlight ? <HighlightedText text={title} query={highlight} /> : title}
            </h3>
            {isCurrent && (
              <span
                title={isPlaying ? "Sonando ahora" : "Pista activa en pausa"}
                className="inline-flex items-end gap-[1.5px] h-[10px] px-1.5 py-0.5 rounded-full bg-[var(--accent-primary,#00f59b)]/15 border border-[var(--accent-primary,#00f59b)]/30 shrink-0"
              >
                {isPlaying ? (
                  <>
                    <span className="spoplayer-eq-bar !w-[2px]" />
                    <span className="spoplayer-eq-bar !w-[2px]" />
                    <span className="spoplayer-eq-bar !w-[2px]" />
                  </>
                ) : (
                  <span className="w-[4px] h-[4px] rounded-full bg-[var(--accent-primary,#00f59b)] self-center" />
                )}
              </span>
            )}
            {repostedBy && (
              <div
                className="flex items-center gap-[4px] text-text-tertiary text-[13px]"
                title={t("common.reposted_by", { name: repostedBy })}
              >
                <RepeatFill size={14} />
                <span>{repostedBy}</span>
              </div>
            )}
          </div>
          <p
            className={`m-0 flex min-w-0 items-center ${artistSizeClass} leading-[1.2] text-text-secondary overflow-hidden`}
            style={{
              fontFamily: "var(--font-inter), sans-serif",
              fontWeight: 350,
            }}
          >
            {explicit && <ExplicitBadge size="md" className="mr-[6px] shrink-0" />}
            {artistsClickable ? (
              <ArtistLink
                name={artists}
                artistId={artistId}
                artistList={artistList}
                onNavigate={onNavigate}
                className="text-text-secondary"
              />
            ) : (
              <span className="truncate select-none">{artists}</span>
            )}
          </p>
        </div>
      </div>

      <div className="flex items-center shrink-0 ml-[16px] gap-[12px]">
        {isDownloaded && (
          <span
            title="Descargada para escuchar sin conexiÃ³n"
            className="flex items-center justify-center text-emerald-400 shrink-0"
          >
            <CheckCircleFill size={15} />
          </span>
        )}
        {releaseDate && (
          <span
            className="text-[14px] text-text-tertiary"
            style={{
              fontFamily: "var(--font-inter), sans-serif",
              fontWeight: 400,
            }}
          >
            {releaseDate}
          </span>
        )}
        {duration && (
          <span
            className="text-[14px] text-text-tertiary"
            style={{
              fontFamily: "var(--font-inter), sans-serif",
              fontWeight: 400,
            }}
          >
            {duration}
          </span>
        )}
        {menuItems && menuItems.length > 0 && (
          <DropdownMenu
            trigger={
              <button
                type="button"
                aria-label={t("common.more_options")}
                className="rounded-md bg-transparent border-0 p-0 text-text-primary transition-all duration-200 active:scale-[0.96] flex items-center justify-center cursor-pointer"
              >
                <More2Fill size={22} />
              </button>
            }
            items={menuItems}
            open={menuOpen}
            onOpenChange={onMenuOpenChange}
            position={menuPosition}
          />
        )}
      </div>
    </div>
  );
}

export default memo(SongCard);
