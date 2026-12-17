import { memo, useState, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import ScrollableRow from "@/shared/ui/ScrollableRow";
import CoverImage from "@/features/covers/ui/CoverImage";
import { playerEngine } from "@/features/player";
import { usePlayerStore } from "@/features/player/store/playerStore";
import { useToast, ScrollableText } from "@/shared/ui";
import { useTranslation } from "@/languages";
import DropdownMenu, { type DropdownMenuItem } from "@/shared/ui/DropdownMenu";
import type { DailyMix } from "../hooks/useDailyMixes";
import { SparklesFill, PlayFill, AddFill } from "@mingcute/react";

interface DailyMixCardProps {
  mix: DailyMix;
  index: number;
}

const MIX_ACCENTS = [
  { badgeBg: "rgba(212, 163, 115, 0.9)", text: "#141210", border: "rgba(212, 163, 115, 0.5)" },
  { badgeBg: "rgba(96, 165, 250, 0.9)", text: "#091526", border: "rgba(96, 165, 250, 0.5)" },
  { badgeBg: "rgba(52, 211, 153, 0.9)", text: "#071f17", border: "rgba(52, 211, 153, 0.5)" },
  { badgeBg: "rgba(244, 114, 182, 0.9)", text: "#260917", border: "rgba(244, 114, 182, 0.5)" },
  { badgeBg: "rgba(167, 139, 250, 0.9)", text: "#140e29", border: "rgba(167, 139, 250, 0.5)" },
  { badgeBg: "rgba(251, 146, 60, 0.9)", text: "#261205", border: "rgba(251, 146, 60, 0.5)" },
] as const;

function DailyMixCard({ mix, index }: DailyMixCardProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [isCardHovered, setIsCardHovered] = useState(false);
  const { t } = useTranslation();
  const { toast } = useToast();
  const navigate = useNavigate();
  const trackDoubleClickBehavior = usePlayerStore(
    (state) => state.trackDoubleClickBehavior,
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState<{ x: number; y: number } | null>(null);
  const clickTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handlePlay = useCallback(() => {
    if (mix.tracks.length === 0) return;
    const firstTrack = mix.tracks[0];
    if (!firstTrack) return;
    void playerEngine.playTrack(
      firstTrack,
      mix.tracks,
      mix.title,
      mix.coverUrl || firstTrack.coverUrl,
    );
  }, [mix]);

  const handleAddQueue = useCallback(() => {
    if (mix.tracks.length === 0) return;
    for (const track of mix.tracks) {
      playerEngine.addToQueue({
        id: track.id,
        title: track.title,
        artists: track.artists,
        coverUrl: track.coverUrl,
        durationMs: track.durationMs,
        playCount: track.playCount ?? 0,
      });
    }
    toast(t("common.added_to_queue"), "checkmark", {
      description: `${mix.title} (${mix.trackCount} ${t("library.tracks")})`,
    });
  }, [mix, toast, t]);

  const menuItems: DropdownMenuItem[] = [
    {
      id: "play",
      label: t("artist.play"),
      icon: <PlayFill size={16} />,
      onClick: handlePlay,
    },
    {
      id: "add_to_queue",
      label: t("artist.add_to_queue"),
      icon: <AddFill size={16} />,
      onClick: handleAddQueue,
    },
  ];

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setMenuPosition({ x: e.clientX, y: e.clientY });
    setMenuOpen(true);
  }, []);

  const handleDoubleClick = useCallback(() => {
    if (trackDoubleClickBehavior === "queue") {
      handleAddQueue();
    } else {
      handlePlay();
    }
  }, [trackDoubleClickBehavior, handleAddQueue, handlePlay]);

  const handleClick = (e: React.MouseEvent) => {
    const detail = (e as React.MouseEvent<HTMLDivElement>).detail;
    if (detail >= 2) {
      if (clickTimerRef.current) {
        clearTimeout(clickTimerRef.current);
        clickTimerRef.current = null;
      }
      handleDoubleClick();
      return;
    }
    clickTimerRef.current = setTimeout(() => {
      clickTimerRef.current = null;
      navigate(`/collection?type=playlist&id=${encodeURIComponent(mix.id)}`);
    }, 200);
  };

  const subtitleText =
    (mix.clusterArtists && mix.clusterArtists.length > 0
      ? mix.clusterArtists.join(", ")
      : mix.description) || "";

  const accent = MIX_ACCENTS[index % MIX_ACCENTS.length];
  const mixNumberLabel = String(index + 1).padStart(2, "0");

  return (
    <div
      className="group flex-shrink-0 w-[175px] cursor-pointer select-none"
      onClick={handleClick}
      onContextMenu={handleContextMenu}
      onMouseEnter={() => setIsCardHovered(true)}
      onMouseLeave={() => setIsCardHovered(false)}
    >
      <div
        className="relative aspect-square w-full overflow-hidden rounded-lg bg-border-alpha-14 border transition-all duration-300"
        style={{ borderColor: isCardHovered ? accent.border : "rgba(255,255,255,0.08)" }}
      >
        {mix.coverUrl && (
          <CoverImage
            src={mix.coverUrl}
            alt={mix.title}
            fill
            sizes="175px"
            className={`object-cover transition-all duration-300 group-hover:scale-[1.03] group-hover:brightness-[1.08] ${
              imageLoaded ? "opacity-100" : "opacity-0"
            }`}
            onLoad={() => setImageLoaded(true)}
          />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/25"
        />
        <span
          className="pointer-events-none absolute top-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wider uppercase shadow-sm"
          style={{ backgroundColor: accent.badgeBg, color: accent.text }}
        >
          Mix {mixNumberLabel}
        </span>
        <span className="pointer-events-none absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/65 backdrop-blur-sm text-[10px] font-medium text-white/90 border border-white/10">
          {mix.trackCount} {t("library.tracks") || "pistas"}
        </span>
      </div>

      <div className="flex flex-col mt-[8px]">
        <span className="truncate text-[14px] font-[500] text-text-primary">
          {mix.title}
        </span>
        <ScrollableText
          text={subtitleText}
          isParentHovered={isCardHovered}
          className="text-[13px] text-text-tertiary"
          fadeColorClass="from-bg-primary"
        />
      </div>

      {menuItems.length > 0 && (
        <DropdownMenu
          trigger={<span />}
          items={menuItems}
          open={menuOpen}
          onOpenChange={(isOpen) => {
            setMenuOpen(isOpen);
            if (!isOpen) setMenuPosition(null);
          }}
          position={menuPosition}
        />
      )}
    </div>
  );
}

export interface DailyMixesSectionProps {
  mixes: DailyMix[];
  isLoading?: boolean;
  isRefreshing?: boolean;
  onRefresh?: () => void;
  headingMarginTop?: string;
}

function DailyMixesSection({
  mixes,
  isLoading = false,
  isRefreshing = false,
  onRefresh,
  headingMarginTop = "mt-[22px]",
}: DailyMixesSectionProps) {
  const { t } = useTranslation();
  if (!isLoading && mixes.length === 0) return null;

  return (
    <div className="flex flex-col">
      <div className={`${headingMarginTop} px-8 flex items-center justify-between`}>
        <div className="flex items-center gap-2.5">
          <div className="flex items-center shrink-0">
            <SparklesFill className="w-5 h-5 text-amber-400" />
          </div>
          <h2
            className="text-text-primary text-[21px] font-semibold m-0 leading-tight tracking-tight"
            style={{ fontFamily: "var(--font-inter), sans-serif" }}
          >
            {t("home.dailyMixes") || "Mixes diarios"}
          </h2>
        </div>

        {onRefresh && mixes.length > 0 && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-medium bg-white/[0.04] hover:bg-white/[0.09] text-text-secondary hover:text-text-primary border border-white/[0.07] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
            title="Regenerar los 6 mixes diarios con tus escuchas recientes"
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={isRefreshing ? "animate-spin" : ""}
              aria-hidden
            >
              <path d="M21 12a9 9 0 1 1-2.64-6.36" />
              <polyline points="21 3 21 9 15 9" />
            </svg>
            <span>{isRefreshing ? "Actualizando..." : "Actualizar"}</span>
          </button>
        )}
      </div>

      <ScrollableRow className="flex gap-[28px] pl-8 pr-8 mt-[12px] overflow-x-auto pb-[2px]">
        {isLoading && mixes.length === 0
          ? Array.from({ length: 6 }).map((_, idx) => (
              <div key={`daily-mix-skeleton-${idx}`} className="flex-shrink-0 w-[175px]">
                <div className="aspect-square w-full rounded-lg skeleton-shimmer" />
                <div className="mt-[8px] h-[14px] w-24 rounded skeleton-shimmer" />
                <div className="mt-[6px] h-[12px] w-36 rounded skeleton-shimmer" />
              </div>
            ))
          : mixes.map((mix, index) => (
              <DailyMixCard key={`daily-mix-${mix.id}-${index}`} mix={mix} index={index} />
            ))}
      </ScrollableRow>
    </div>
  );
}

export default memo(DailyMixesSection);

