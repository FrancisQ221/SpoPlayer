import { useMemo, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import CoverFlow3D, { type CoverFlowItem } from "@/shared/ui/CoverFlow3D";
import { useCustomizationStore } from "@/features/settings/store/customizationStore";
import AlbumCard from "@/features/collection/ui/AlbumCard";
import PlaylistCard from "./PlaylistCard";
import CoverImage from "@/features/covers/ui/CoverImage";
import DropdownMenu, { type DropdownMenuItem } from "@/shared/ui/DropdownMenu";
import type {
  LibraryItemViewModel,
  LibraryTab,
  LibraryViewMode,
} from "../types";
import { useTranslation } from "@/languages";
import { useModalStore } from "../store/modalStore";
import { useHiddenPlaylistsStore } from "../store/hiddenPlaylistsStore";
import { useToast } from "@/shared/ui";
import { LuTrash2, LuEye, LuEyeOff } from "react-icons/lu";
import {
  More2Fill,
  PlaylistFill,
  DiscLine,
  User1Line,
  Search2Line,
  AddLine,
  LinkLine,
  Search3Fill,
} from "@mingcute/react";

interface LibraryGridProps {
  items: LibraryItemViewModel[];
  loadingMore: boolean;
  hasMore: boolean;
  hasSearchQuery: boolean;
  activeTab: LibraryTab;
  viewMode?: LibraryViewMode;
  sentinelRef: (node: HTMLDivElement | null) => void;
  prependNode?: React.ReactNode;
}

function LoadingSkeletonGrid({ circle = false }: { circle?: boolean }) {
  return (
    <div className="flex flex-col gap-[8px]">
      <div
        className={`aspect-square w-full animate-pulse bg-border-alpha-14 ${
          circle ? "rounded-full" : "rounded-md"
        }`}
      />
      <div className="h-[13px] w-[78%] animate-pulse rounded bg-border-alpha-33" />
      <div className="h-[11px] w-[56%] animate-pulse rounded bg-border-alpha-14" />
    </div>
  );
}

function LoadingSkeletonList() {
  return (
    <div className="flex items-center gap-[14px] p-[8px] rounded-lg">
      <div className="h-[48px] w-[48px] shrink-0 animate-pulse rounded-md bg-border-alpha-14" />
      <div className="flex flex-col gap-[6px] flex-1">
        <div className="h-[14px] w-[35%] animate-pulse rounded bg-border-alpha-33" />
        <div className="h-[12px] w-[20%] animate-pulse rounded bg-border-alpha-14" />
      </div>
    </div>
  );
}

function useItemMenuItems(item: LibraryItemViewModel): DropdownMenuItem[] {
  const { t } = useTranslation();
  const { toast } = useToast();
  const isOwnedPlaylist =
    item.kind === "playlist" &&
    Boolean(item.isOwned || item.href.startsWith("/library/playlist"));
  const isHidden = useHiddenPlaylistsStore((s) => s.hiddenIds.includes(item.id));
  const hidePlaylist = useHiddenPlaylistsStore((s) => s.hidePlaylist);
  const unhidePlaylist = useHiddenPlaylistsStore((s) => s.unhidePlaylist);

  return useMemo(() => {
    const entityType =
      item.kind === "artist"
        ? "artist"
        : item.kind === "album"
          ? "album"
          : "playlist";
    const items: DropdownMenuItem[] = [];

    if (isOwnedPlaylist) {
      items.push({
        id: "toggle-hide-playlist",
        label: isHidden ? "Mostrar playlist" : "Ocultar playlist",
        icon: isHidden ? <LuEye size={15} /> : <LuEyeOff size={15} />,
        onClick: () => {
          if (isHidden) {
            unhidePlaylist(item.id);
            toast(`"${item.title}" ahora es visible`, "info");
          } else {
            hidePlaylist(item.id);
            toast(`"${item.title}" ocultada`, "info", {
              description: "Puedes volver a verla en Biblioteca → Ocultas",
            });
          }
        },
      });
    }

    items.push({
      id: "remove-from-library",
      label: t("common.remove_from_library"),
      icon: <LuTrash2 size={15} />,
      danger: true,
      onClick: () => {
        useModalStore.getState().openRemoveFromLibrary({
          id: item.id,
          title: item.title,
          coverUrl: item.imageUrl,
          type: entityType,
          subtitle: item.subtitle,
          isOwned: item.isOwned ?? (item.kind === "playlist" ? item.href.startsWith("/library/playlist") : false),
        });
      },
    });

    return items;
  }, [
    item.id,
    item.title,
    item.imageUrl,
    item.subtitle,
    item.kind,
    item.isOwned,
    item.href,
    isOwnedPlaylist,
    isHidden,
    hidePlaylist,
    unhidePlaylist,
    toast,
    t,
  ]);
}

function LibraryItemCard({ item }: { item: LibraryItemViewModel }) {
  const menuItems = useItemMenuItems(item);

  if (item.kind === "album") {
    return (
      <AlbumCard
        id={item.id}
        title={item.title}
        coverUrl={item.imageUrl}
        trackCount={item.trackCount}
        menuItems={menuItems}
      />
    );
  }

  return (
    <PlaylistCard
      title={item.title}
      author={item.subtitle}
      imageUrl={item.imageUrl}
      coverUrls={item.coverUrls}
      variant={item.kind === "artist" ? "artist" : "playlist"}
      href={item.href}
      menuItems={menuItems}
      isHidden={item.isHidden}
    />
  );
}

function LibraryItemRow({ item }: { item: LibraryItemViewModel }) {
  const menuItems = useItemMenuItems(item);
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState<{
    x: number;
    y: number;
  } | null>(null);

  const handleContextMenu = useCallback(
    (e: React.MouseEvent) => {
      if (menuItems.length === 0) return;
      e.preventDefault();
      e.stopPropagation();
      setMenuPosition({ x: e.clientX, y: e.clientY });
      setMenuOpen(true);
    },
    [menuItems],
  );

  return (
    <div
      onContextMenu={handleContextMenu}
      onClick={() => navigate(item.href)}
      className="w-full flex items-center justify-between rounded-md p-[8px] outline-none transition-colors duration-150 ease-out cursor-pointer hover:bg-border-alpha-14 select-none"
    >
      <div className="flex items-center gap-[16px] min-w-0">
        <div
          className={`relative h-[48px] w-[48px] shrink-0 overflow-hidden bg-border-alpha-14 ${
            item.kind === "artist" ? "rounded-full" : "rounded-md"
          }`}
        >
          {item.imageUrl ? (
            <CoverImage
              src={item.imageUrl}
              alt={item.title}
              fill
              sizes="48px"
              placeholder="blur"
              blurDataURL="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0OCIgaGVpZ2h0PSI0OCI+PHJlY3Qgd2lkdGg9IjQ4IiBoZWlnaHQ9IjQ4IiBmaWxsPSIjMTIxMjEyIi8+PC9zdmc+"
              className="object-cover pointer-events-none"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-text-tertiary">
              <PlaylistFill size={20} />
            </div>
          )}
        </div>

        <div className="min-w-0 flex flex-col gap-[2px]">
          <div className="flex items-center gap-[8px]">
            <h3
              className={`m-0 max-w-[min(52vw,560px)] overflow-hidden text-ellipsis whitespace-nowrap text-[16px] leading-[1.2] ${
                item.isHidden ? "text-text-secondary" : "text-text-primary"
              }`}
              style={{
                fontFamily: "var(--font-inter), sans-serif",
                fontWeight: 400,
              }}
              title={item.title}
            >
              {item.title}
            </h3>
            {item.isHidden && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/10 text-[10.5px] font-medium text-text-secondary shrink-0">
                <LuEyeOff size={10} />
                Oculta
              </span>
            )}
          </div>
          <p
            className="m-0 flex min-w-0 items-center text-[15px] leading-[1.2] overflow-hidden text-text-secondary"
            style={{
              fontFamily: "var(--font-inter), sans-serif",
              fontWeight: 350,
            }}
          >
            {item.subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center shrink-0 ml-[16px] gap-[16px]">
        {item.trackCount !== undefined && (
          <span
            className="text-[14px] text-text-tertiary"
            style={{
              fontFamily: "var(--font-inter), sans-serif",
              fontWeight: 400,
            }}
          >
            {item.trackCount === 1
              ? `1 ${t("library.track")}`
              : `${item.trackCount.toLocaleString()} ${t("library.tracks")}`}
          </span>
        )}

        {menuItems.length > 0 && (
          <DropdownMenu
            trigger={
              <button
                type="button"
                aria-label={t("common.more_options")}
                className="rounded-md bg-transparent border-0 p-0 text-text-primary transition-all duration-200 active:scale-[0.96] flex items-center justify-center cursor-pointer opacity-70 hover:opacity-100"
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen(!menuOpen);
                }}
              >
                <More2Fill size={22} />
              </button>
            }
            items={menuItems}
            open={menuOpen}
            onOpenChange={setMenuOpen}
            position={menuPosition}
          />
        )}
      </div>
    </div>
  );
}

function EmptyLibraryState({
  activeTab,
  hasSearchQuery,
}: {
  activeTab: LibraryTab;
  hasSearchQuery: boolean;
}) {
  const { t } = useTranslation();

  if (hasSearchQuery) {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center gap-[6px] text-center px-[20px]">
        <h3 className="m-0 text-[17px] font-[500] text-text-primary">
          {t("common.no_results")}
        </h3>
        <p className="m-0 text-[13px] text-text-tertiary max-w-[320px]">
          {t("common.try_another_search_clear")}
        </p>
      </div>
    );
  }

  if (activeTab === "playlists") {
    return (
      <div className="flex min-h-[320px] flex-col items-center justify-center gap-[14px] text-center px-[20px]">
        <div className="flex flex-col gap-[6px] max-w-[360px]">
          <h3 className="m-0 text-[18px] font-[500] text-text-primary">
            {t("library.no_playlists_title")}
          </h3>
          <p className="m-0 text-[13px] text-text-tertiary leading-relaxed">
            {t("library.no_playlists_desc")}
          </p>
        </div>
        <div className="flex items-center justify-center gap-[10px] flex-wrap mt-[4px]">
          <button
            type="button"
            onClick={() => useModalStore.getState().openCreatePlaylist()}
            className="inline-flex items-center gap-[6px] !h-[36px] rounded-lg px-[16px] text-[13px] font-semibold bg-[var(--accent-primary,#00f59b)] text-[var(--btn-primary-text,#05120a)] hover:bg-[var(--accent-secondary,#39ffb4)] hover:shadow-[0_0_15px_var(--border-white-alpha-33)] active:scale-[0.96] transition-all border-0 cursor-pointer"
            style={{ fontFamily: "var(--font-inter), sans-serif" }}
          >
            <AddLine size={16} />
            <span>{t("library.create_playlist")}</span>
          </button>
          <button
            type="button"
            onClick={() => useModalStore.getState().openImportPlaylist()}
            className="inline-flex items-center gap-[6px] !h-[36px] rounded-lg px-[16px] text-[13px] font-semibold bg-bg-elevated border border-border-primary hover:border-[var(--accent-primary,#00f59b)]/50 text-text-primary hover:text-[var(--accent-primary,#00f59b)] active:scale-[0.96] transition-all cursor-pointer"
            style={{ fontFamily: "var(--font-inter), sans-serif" }}
          >
            <LinkLine size={16} />
            <span>Importar desde otra app</span>
          </button>
        </div>
      </div>
    );
  }

  if (activeTab === "albums") {
    return (
      <div className="flex min-h-[320px] flex-col items-center justify-center gap-[14px] text-center px-[20px]">
        <div className="flex flex-col gap-[6px] max-w-[360px]">
          <h3 className="m-0 text-[18px] font-[500] text-text-primary">
            {t("library.no_albums_title")}
          </h3>
          <p className="m-0 text-[13px] text-text-tertiary leading-relaxed">
            {t("library.no_albums_desc")}
          </p>
        </div>
        <button
          type="button"
          onClick={() => useModalStore.getState().openSearch()}
          className="inline-flex items-center gap-[6px] !h-[36px] rounded-lg px-[16px] text-[13px] font-[500] bg-bg-elevated border border-border-primary text-text-primary hover:bg-border-alpha-14 active:scale-[0.96] transition-all cursor-pointer mt-[2px]"
          style={{ fontFamily: "var(--font-inter), sans-serif" }}
        >
          <Search3Fill size={15} />
          <span>{t("library.search_music")}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="flex min-h-[320px] flex-col items-center justify-center gap-[14px] text-center px-[20px]">
      <div className="flex flex-col gap-[6px] max-w-[360px]">
        <h3 className="m-0 text-[18px] font-[500] text-text-primary">
          {t("library.no_artists_title")}
        </h3>
        <p className="m-0 text-[13px] text-text-tertiary leading-relaxed">
          {t("library.no_artists_desc")}
        </p>
      </div>
      <button
        type="button"
        onClick={() => useModalStore.getState().openSearch()}
        className="inline-flex items-center gap-[6px] !h-[36px] rounded-lg px-[16px] text-[13px] font-[500] bg-bg-elevated border border-border-primary text-text-primary hover:bg-border-alpha-14 active:scale-[0.96] transition-all cursor-pointer mt-[2px]"
        style={{ fontFamily: "var(--font-inter), sans-serif" }}
      >
        <Search3Fill size={15} />
        <span>{t("library.search_music")}</span>
      </button>
    </div>
  );
}

interface LibraryGridProps {
  items: LibraryItemViewModel[];
  loadingMore: boolean;
  hasMore: boolean;
  hasSearchQuery: boolean;
  activeTab: LibraryTab;
  viewMode?: LibraryViewMode;
  sentinelRef: (node: HTMLDivElement | null) => void;
  prependNode?: React.ReactNode;
  prependNodes?: React.ReactNode[];
  likedCount?: number;
}

export default function LibraryGrid({
  items,
  loadingMore,
  hasMore,
  hasSearchQuery,
  activeTab,
  viewMode = "grid",
  sentinelRef,
  prependNode,
  prependNodes,
  likedCount,
}: LibraryGridProps) {
  const prepends = useMemo(() => {
    if (prependNodes && prependNodes.length > 0) return prependNodes;
    if (prependNode) return [prependNode];
    return [];
  }, [prependNode, prependNodes]);

  const coverFlowItems = useMemo<CoverFlowItem[]>(() => {
    const mapped: CoverFlowItem[] = items.map((item) => ({
      id: item.id,
      title: item.title,
      subtitle: item.subtitle,
      imageUrl: item.imageUrl,
      coverUrls: item.coverUrls,
      kind: item.kind,
      href: item.href,
      trackCount: item.trackCount,
      isOwned: item.isOwned,
      badgeLabel:
        item.kind === "album"
          ? "Álbum"
          : item.kind === "artist"
            ? "Artista"
            : "Playlist",
    }));

    if (activeTab === "playlists" && !hasSearchQuery && likedCount !== undefined) {
      return [
        {
          id: "__likes__",
          title: "Tus Me Gusta",
          subtitle: "Colección personal",
          imageUrl: "",
          kind: "likes",
          href: "/library/playlist?id=likes",
          trackCount: likedCount,
          badgeLabel: "Favoritos",
        },
        ...mapped,
      ];
    }

    return mapped;
  }, [items, activeTab, hasSearchQuery, likedCount]);

  if (items.length === 0 && prepends.length === 0) {
    return (
      <EmptyLibraryState
        activeTab={activeTab}
        hasSearchQuery={hasSearchQuery}
      />
    );
  }

  if (viewMode === "coverflow") {
    return (
      <div className="pb-[28px] space-y-4">
        <CoverFlow3D
          items={coverFlowItems}
          title="Estantería 3D · Cover Flow"
          subtitle="Desliza o usa las flechas · Toca la portada central para voltear a la contraportada"
        />
        {hasMore && (
          <div ref={sentinelRef} className="h-4 w-full flex items-center justify-center">
            {loadingMore && (
              <span className="text-xs text-white/50">Cargando más elementos...</span>
            )}
          </div>
        )}
      </div>
    );
  }

  if (viewMode === "list") {
    return (
      <div className="flex flex-col gap-[4px] pb-[24px] -mx-[8px]">
        {prepends.map((node, index) => (
          <div key={`prepend-${index}`} className="w-full">
            {node}
          </div>
        ))}
        {items.map((item) => (
          <LibraryItemRow key={`${item.kind}:${item.id}`} item={item} />
        ))}

        {loadingMore
          ? Array.from({ length: 4 }, (_, index) => (
              <LoadingSkeletonList key={`loader-${index}`} />
            ))
          : null}

        {hasMore ? (
          <div ref={sentinelRef} className="h-[2px] w-full" />
        ) : null}
      </div>
    );
  }

  const uiDensity = useCustomizationStore((s) => s.uiDensity);
  const isCompactDensity = uiDensity === "compact";

  return (
    <div
      className={`grid pb-[24px] ${
        isCompactDensity
          ? "grid-cols-[repeat(auto-fill,minmax(146px,1fr))] gap-[14px]"
          : "grid-cols-[repeat(auto-fill,minmax(165px,1fr))] gap-[24px]"
      }`}
    >
      {prepends.map((node, index) => (
        <div
          key={`prepend-${index}`}
          className="w-full transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
        >
          {node}
        </div>
      ))}
      {items.map((item) => (
        <div
          key={`${item.kind}:${item.id}`}
          className="w-full transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
        >
          <LibraryItemCard item={item} />
        </div>
      ))}

      {loadingMore
        ? Array.from({ length: 6 }, (_, index) => (
            <div key={`loader-${index}`} className="w-full">
              <LoadingSkeletonGrid
                circle={items[index]?.kind === "artist"}
              />
            </div>
          ))
        : null}

      {hasMore ? <div ref={sentinelRef} className="h-[2px] w-full" /> : null}
    </div>
  );
}

