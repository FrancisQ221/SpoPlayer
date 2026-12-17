import { useMemo, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import PopularTracksSection from "./PopularTracksSection";
import DailyMixesSection from "./DailyMixesSection";
import ThemedHomeShowcase from "./ThemedHomeShowcase";
import HomePageSkeleton from "./HomePageSkeleton";
import CoverFlow3D, { type CoverFlowItem } from "@/shared/ui/CoverFlow3D";
import type { PopularItem } from "../hooks/usePopularTracks";
import type { DailyMix } from "../hooks/useDailyMixes";
import {
  usePopular,
  usePopularTracksOnly,
  usePopularTracksAllTime,
} from "../hooks/usePopularTracks";
import { useRecentlyPlayed } from "../hooks/useRecentlyPlayed";
import { useDailyMixes } from "../hooks/useDailyMixes";
import { useLikedTracks } from "@/features/library/hooks/useLikedTracks";
import { playerEngine, usePlayerStore } from "@/features/player";
import { useCoverDominantColor } from "@/shared/lib/coverColor";
import SongCard from "@/features/player/ui/SongCard";
import SongCardWithMenu from "@/features/player/ui/SongCardWithMenu";
import { useTranslation } from "@/languages";
import {
  useIsContentTransparent,
  useCustomizationStore,
} from "@/features/settings/store/customizationStore";
import {
  FireFill,
  TrophyFill,
  TimeFill,
  AlbumFill,
  PlaylistFill,
  HeartFill,
  FlashCircleFill,
} from "@mingcute/react";

function buildHomeCoverFlowItems(
  dailyMixes: DailyMix[] | undefined,
  popularAlbums: PopularItem[] | undefined,
  popularPlaylists: PopularItem[] | undefined,
): CoverFlowItem[] {
  const list: CoverFlowItem[] = [];

  for (const mix of dailyMixes ?? []) {
    list.push({
      id: mix.id,
      title: mix.title,
      subtitle: mix.description || mix.clusterArtists.slice(0, 3).join(", "),
      imageUrl: mix.coverUrl || mix.tracks[0]?.coverUrl || "",
      kind: "mix",
      trackCount: mix.trackCount || mix.tracks.length,
      preloadedTracks: mix.tracks,
      badgeLabel: "Daily Mix",
    });
  }

  for (const entry of popularAlbums ?? []) {
    if (entry.type !== "album") continue;
    list.push({
      id: entry.item.id,
      title: entry.item.title,
      subtitle: entry.item.artist,
      imageUrl: entry.item.coverUrl || "",
      kind: "album",
      href: `/collection?type=album&id=${encodeURIComponent(entry.item.id)}`,
      trackCount: entry.item.totalTracks,
      badgeLabel: "Álbum",
    });
  }

  for (const entry of popularPlaylists ?? []) {
    if (entry.type !== "playlist") continue;
    list.push({
      id: entry.item.id,
      title: entry.item.title,
      subtitle: entry.item.owner || "Playlist",
      imageUrl: entry.item.coverUrl || "",
      kind: "playlist",
      href: `/collection?type=playlist&id=${encodeURIComponent(entry.item.id)}`,
      trackCount: entry.item.totalTracks,
      badgeLabel: "Playlist",
    });
  }

  return list;
}

export default function HomePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const hasCustomBg = useIsContentTransparent();
  const lowPowerVisuals = useCustomizationStore((s) => s.lowPowerVisuals);
  const uiDensity = useCustomizationStore((s) => s.uiDensity);
  const homeShowShowcase = useCustomizationStore((s) => s.homeShowShowcase);
  const homeShowCoverFlow = useCustomizationStore((s) => s.homeShowCoverFlow);
  const setHomeShowCoverFlow = useCustomizationStore((s) => s.setHomeShowCoverFlow);
  const homeShowGlobalSections = useCustomizationStore((s) => s.homeShowGlobalSections);
  const currentTrackCover = usePlayerStore((s) => s.currentTrack?.coverUrl ?? null);
  const dynamicHomeGlow = useCoverDominantColor(
    !lowPowerVisuals && !hasCustomBg ? currentTrackCover : null,
  );
  const { data: likedData, isLoading: likedLoading } = useLikedTracks();

  const { data: popularItems, isLoading: popularLoading } = usePopular(100);
  const { data: popularTracksOnly, isLoading: tracksLoading } = usePopularTracksOnly(20);
  const { data: popularTracksAllTime, isLoading: allTimeLoading } = usePopularTracksAllTime(20);
  const { data: recentlyPlayed, isLoading: recentLoading } = useRecentlyPlayed(20);
  const {
    data: dailyMixes,
    isLoading: dailyMixesLoading,
    isRefreshing: dailyMixesRefreshing,
    refresh: refreshDailyMixes,
  } = useDailyMixes();

  const popularAlbums = popularItems?.filter((it) => it.type === "album") ?? [];
  const popularPlaylists = popularItems?.filter((it) => it.type === "playlist") ?? [];

  // Ambient time-of-day colored glow
  const glowClass = useMemo(() => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) {
      return "from-amber-500/20 via-orange-500/10 to-transparent";
    } else if (hour >= 12 && hour < 17) {
      return "from-amber-400/20 via-sky-500/10 to-transparent";
    } else if (hour >= 17 && hour < 22) {
      return "from-rose-500/20 via-purple-500/10 to-transparent";
    }
    return "from-indigo-600/25 via-violet-600/15 to-transparent";
  }, []);

  // Quick mix items: up to 5 recently played items (tracks or albums)
  const quickRecentItems = useMemo(() => {
    return (recentlyPlayed || []).slice(0, 5);
  }, [recentlyPlayed]);

  const hasEnoughQuickData = quickRecentItems.length >= 1;

  // If we already have any data in memory, render immediately with zero delay
  const hasAnyData = Boolean(
    (popularTracksOnly && popularTracksOnly.length > 0) ||
    (popularItems && popularItems.length > 0) ||
    (recentlyPlayed && recentlyPlayed.length > 0) ||
    (likedData && likedData.total > 0),
  );

  const isReady = hasAnyData || !tracksLoading;
  const [skeletonExited, setSkeletonExited] = useState(() => hasAnyData || !tracksLoading);

  useEffect(() => {
    if (isReady && !skeletonExited) {
      setSkeletonExited(true);
    }
  }, [isReady, skeletonExited]);

  const quickCardClass = hasCustomBg
    ? "apple-glass-action"
    : "bg-bg-elevated hover:bg-[#dedee3] dark:hover:bg-border-alpha-14 transition-colors duration-150 ease-out";

  return (
    <div className="relative h-full w-full overflow-y-auto overflow-x-hidden bg-transparent">
      <div
        data-window-drag
        className="sticky top-0 z-20 h-[32px] w-full shrink-0 select-none pointer-events-auto"
        style={{ marginBottom: "-32px" }}
        aria-hidden="true"
      />
      {!lowPowerVisuals && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-10 left-0 right-0 h-[280px] transition-all duration-700 ${
            dynamicHomeGlow || hasCustomBg ? "" : `bg-gradient-to-b ${glowClass}`
          }`}
          style={{
            opacity: hasCustomBg ? 0.24 : dynamicHomeGlow ? 0.22 : 0.65,
            background: dynamicHomeGlow
              ? `radial-gradient(ellipse 68% 90% at 24% 0%, ${dynamicHomeGlow}, transparent 72%)`
              : hasCustomBg
                ? "radial-gradient(ellipse 60% 85% at 18% 0%, var(--accent-primary, #00f59b), transparent 72%)"
                : undefined,
          }}
        />
      )}

      <div className="relative z-1 grid grid-cols-1 items-start w-full">
        {/* Real Content Layer */}
        {isReady && (
          <div
            className="col-start-1 row-start-1 w-full"
            style={{ paddingBottom: "var(--miniplayer-clearance, 24px)" }}
          >
            {/* Theme-specific unique layout showcase */}
            {homeShowShowcase && (
              <ThemedHomeShowcase
                dailyMixes={dailyMixes}
                quickRecentItems={quickRecentItems}
                popularTracks={popularTracksOnly ?? []}
                likedCount={likedData.total}
              />
            )}

            {hasEnoughQuickData && (
              <div className="flex flex-col">
                <div className={`${uiDensity === "compact" ? "mt-[14px]" : "mt-[20px]"} px-8 flex items-center justify-between`}>
                  <div className="flex items-center gap-2.5">
                    <div className="flex items-center shrink-0">
                      <FlashCircleFill className="w-5 h-5 text-amber-400" />
                    </div>
                    <h2
                      className="text-text-primary text-[21px] font-semibold m-0 leading-tight tracking-tight"
                      style={{ fontFamily: "var(--font-inter), sans-serif" }}
                    >
                      {t("home.speedDial") || "Speed dial"}
                    </h2>
                  </div>
                </div>

                <div className={`px-8 ${uiDensity === "compact" ? "mt-[8px] gap-1.5" : "mt-[12px] gap-2"} relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`}>
                  <SongCard
                    title={t("library.liked_songs") || "Canciones que te gustan"}
                    artists={`${likedData.total} ${likedData.total === 1 ? (t("library.song") || "canción") : (t("library.songs") || "canciones")}`}
                    artistsClickable={false}
                    coverUrl=""
                    icon={<HeartFill size={22} className={hasCustomBg ? "text-white/80" : "text-zinc-400 dark:text-zinc-500"} />}
                    onPlay={() => navigate("/library/playlist?id=likes")}
                    compact
                    className={quickCardClass}
                  />

                  {/* Recently Played Quick Cards */}
                  {quickRecentItems.map((entry, idx) => {
                    if (entry.type === "album") {
                      const album = entry.item;
                      return (
                        <SongCardWithMenu
                          key={`quick-album-${album.id}-${idx}`}
                          id={album.id}
                          title={album.title}
                          artists={album.artist}
                          coverUrl={album.coverUrl ?? ""}
                          onPlay={() =>
                            navigate(
                              `/collection?type=album&id=${encodeURIComponent(album.id)}`,
                            )
                          }
                          searchType="album"
                          compact
                          className={quickCardClass}
                        />
                      );
                    }
                    if (entry.type === "track") {
                      const track = entry.item;
                      return (
                        <SongCardWithMenu
                          key={`quick-track-${track.id}-${idx}`}
                          id={track.id}
                          title={track.title}
                          artists={track.artists}
                          coverUrl={track.coverUrl ?? ""}
                          durationMs={track.durationMs}
                          explicit={track.explicit}
                          onPlay={() => {
                            void playerEngine.playTrack(
                              track,
                              [track],
                              `${track.title} Radio`,
                              track.coverUrl,
                            );
                          }}
                          searchType="track"
                          compact
                          className={quickCardClass}
                        />
                      );
                    }
                    return null;
                  })}
                </div>
              </div>
            )}

            {/* Daily Mixes (Hecho para ti) */}
            {(dailyMixesLoading || (dailyMixes && dailyMixes.length > 0)) && (
              <DailyMixesSection
                mixes={dailyMixes}
                isLoading={dailyMixesLoading}
                isRefreshing={dailyMixesRefreshing}
                onRefresh={refreshDailyMixes}
                headingMarginTop={uiDensity === "compact" ? "mt-[14px]" : "mt-[22px]"}
              />
            )}

            {/* Cover Flow 3D Showcase (controlled from Appearance settings) */}
            {homeShowCoverFlow && (() => {
              const shelfItems = buildHomeCoverFlowItems(
                dailyMixes,
                popularAlbums,
                popularPlaylists,
              );
              if (shelfItems.length === 0) return null;
              return (
                <div className={`px-8 ${uiDensity === "compact" ? "mt-[14px]" : "mt-[22px]"} flex flex-col gap-2`}>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setHomeShowCoverFlow(false)}
                      className="h-7 px-3 rounded-lg bg-[#121619] hover:bg-white/[0.06] border border-white/10 text-[11.5px] text-white/75 hover:text-white cursor-pointer"
                    >
                      Ocultar Estantería 3D
                    </button>
                  </div>
                  <CoverFlow3D
                    compact
                    title="Estantería 3D · Contraportada física"
                    subtitle="Toca la carátula central para girarla 180° y reproducir cualquier tema"
                    items={shelfItems}
                  />
                </div>
              );
            })()}

            {/* Listening Right Now (Tendencias) */}
            {homeShowGlobalSections && popularTracksOnly && popularTracksOnly.length > 0 && (
              <PopularTracksSection
                title={t("home.whatEveryonesOn") || "Lo que todos estÃ¡n escuchando"}
                icon={<FireFill className="w-5 h-5 text-amber-500" />}
                items={popularTracksOnly}
                headingMarginTop="mt-[22px]"
              />
            )}

            {/* Jump Back In (Historial reciente) */}
            {recentlyPlayed && recentlyPlayed.length > 0 && (
              <PopularTracksSection
                title={t("home.jumpBackIn") || "Volver a escuchar"}
                icon={<TimeFill className="w-5 h-5 text-sky-400" />}
                items={recentlyPlayed}
                headingMarginTop={uiDensity === "compact" ? "mt-[14px]" : "mt-[22px]"}
              />
            )}

            {/* Most Listened of All Time */}
            {homeShowGlobalSections && popularTracksAllTime && popularTracksAllTime.length > 0 && (
              <PopularTracksSection
                title={t("home.mostListened") || "MÃ¡s escuchadas de todos los tiempos"}
                icon={<TrophyFill className="w-5 h-5 text-yellow-500" />}
                items={popularTracksAllTime}
                headingMarginTop="mt-[22px]"
              />
            )}

            {/* Top Albums */}
            {homeShowGlobalSections && popularAlbums && popularAlbums.length > 0 && (
              <PopularTracksSection
                title={t("home.popularAlbums") || "Ãlbumes populares"}
                icon={<AlbumFill className="w-5 h-5 text-emerald-400" />}
                items={popularAlbums}
                headingMarginTop="mt-[22px]"
              />
            )}

            {/* Popular Playlists */}
            {homeShowGlobalSections && popularPlaylists && popularPlaylists.length > 0 && (
              <PopularTracksSection
                title={t("home.popularPlaylists") || "Listas de reproducciÃ³n populares"}
                icon={<PlaylistFill className="w-5 h-5 text-rose-400" />}
                items={popularPlaylists}
                headingMarginTop="mt-[22px]"
              />
            )}
          </div>
        )}

        {/* Skeleton Layer */}
        {!skeletonExited && (
          <div
            className={`col-start-1 row-start-1 w-full z-10 transition-opacity duration-300 ease-out ${
              isReady ? "opacity-0 pointer-events-none" : "opacity-100 pointer-events-auto"
            }`}
            onTransitionEnd={() => setSkeletonExited(true)}
          >
            <HomePageSkeleton glowClass={glowClass} showQuickGrid={hasEnoughQuickData} />
          </div>
        )}
      </div>
    </div>
  );
}
