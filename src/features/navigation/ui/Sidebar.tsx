import { memo, useMemo, useState } from "react";
import AppImage from "@/features/covers/ui/AppImage";
import CoverImage from "@/features/covers/ui/CoverImage";
import { Link, useLocation } from "react-router-dom";
import { sidebarNavItems } from "../data/navigation";
import logo from "@/assets/spoplayer-logo.png";
import { useTranslation } from "@/languages";
import { useTheme } from "next-themes";
import {
  useModalStore,
  usePlaylistsList,
  useExternalItems,
  useLikedTrackCount,
  useAddPlaylistTracks,
  useLikeTrack,
  useHiddenPlaylistsStore,
} from "@/features/library";
import { ApiError } from "@/shared/api";
import {
  useCustomizationStore,
  getBlockStyle,
  useDynamicLogo,
} from "@/features/settings";
import { Tooltip, useToast } from "@/shared/ui";
import { APP_VERSION } from "@/shared/config/version";
import {
  LayoutLeftLine,
  AddLine,
  LinkLine,
  HeartFill,
  PlaylistFill,
} from "@mingcute/react";

export interface SidebarProps {
  isExpanded: boolean;
  onToggleExpand: () => void;
  isEdgeToEdge?: boolean;
}

function Sidebar({
  isExpanded,
  onToggleExpand,
  isEdgeToEdge = false,
}: SidebarProps) {
  const location = useLocation();
  const { pathname, search } = location;
  const { t } = useTranslation();
  const openCreatePlaylist = useModalStore((state) => state.openCreatePlaylist);
  const openImportPlaylist = useModalStore((state) => state.openImportPlaylist);

  const { data: playlistsData } = usePlaylistsList();
  const { data: externalPlaylists = [] } = useExternalItems("playlist");
  const { data: likedCount } = useLikedTrackCount();
  const addPlaylistTrack = useAddPlaylistTracks();
  const likeTrackMutation = useLikeTrack();
  const hiddenIds = useHiddenPlaylistsStore((s) => s.hiddenIds);
  const { toast } = useToast();
  const [dragOverTargetId, setDragOverTargetId] = useState<string | null>(null);
  const { logoSrc, accentColor } = useDynamicLogo();

  const handleTrackDropOnTarget = async (
    targetId: "likes" | string,
    targetTitle: string,
    e: React.DragEvent,
  ) => {
    e.preventDefault();
    setDragOverTargetId(null);
    const raw = e.dataTransfer.getData("application/x-spoplayer-track");
    if (!raw) return;
    try {
      const payload = JSON.parse(raw) as { id?: string; title?: string };
      if (!payload.id) return;
      if (targetId === "likes") {
        await likeTrackMutation.mutateAsync(payload.id);
        toast("Añadida a Mis Me Gustas", "checkmark", { description: payload.title });
      } else {
        await addPlaylistTrack.mutateAsync({ playlistId: targetId, trackId: payload.id });
        toast(`Añadida a "${targetTitle}"`, "checkmark", { description: payload.title });
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        toast("La canción ya está en esta lista", "info");
      } else {
        toast("No se pudo añadir la canción", "error");
      }
    }
  };

  const isLikesActive = pathname === "/library/playlist" && search.includes("id=likes");

  const isItemHrefActive = (href: string) => {
    if (href.startsWith("/library/playlist?id=")) {
      const id = href.split("id=")[1];
      return pathname === "/library/playlist" && search.includes(`id=${id}`);
    }
    if (href.startsWith("/collection?")) {
      return pathname === "/collection" && search === href.replace("/collection", "");
    }
    return pathname + search === href;
  };

  const { appPlaylists, importedPlaylists } = useMemo(() => {
    const hiddenSet = new Set(hiddenIds);
    const list = (playlistsData?.playlists ?? []).filter((p) => !hiddenSet.has(p.id));
    let importedIds: string[] = [];
    try {
      importedIds = JSON.parse(localStorage.getItem("spoplayer:imported-playlists") || "[]");
    } catch {}

    const isImported = (p: { id: string; description?: string }) => {
      if (importedIds.includes(p.id)) return true;
      if (p.description && /import/i.test(p.description)) return true;
      return false;
    };

    const appCreated = list.filter((p) => !isImported(p)).map((p) => ({
      id: p.id,
      title: p.title,
      trackCount: p.trackCount,
      coverUrl: p.coverUrl || (p.coverUrls && p.coverUrls[0]) || "",
      href: `/library/playlist?id=${encodeURIComponent(p.id)}`,
    }));

    const importedOwned = list.filter((p) => isImported(p)).map((p) => ({
      id: p.id,
      title: p.title,
      trackCount: p.trackCount,
      coverUrl: p.coverUrl || (p.coverUrls && p.coverUrls[0]) || "",
      href: `/library/playlist?id=${encodeURIComponent(p.id)}`,
    }));

    const importedExternal = externalPlaylists.map((p) => ({
      id: p.id,
      title: p.title,
      trackCount: p.trackCount || 0,
      coverUrl: p.imageUrl || "",
      href: p.href || `/collection?type=playlist&id=${encodeURIComponent(p.id)}`,
    }));

    const allImported = [...importedOwned];
    for (const ext of importedExternal) {
      if (!allImported.some((it) => it.id === ext.id)) {
        allImported.push(ext);
      }
    }

    return { appPlaylists: appCreated, importedPlaylists: allImported };
  }, [playlistsData, externalPlaylists, hiddenIds]);

  const isRouteActive = (href: string) => {
    return pathname === href || pathname?.startsWith(`${href}/`);
  };

  const isItemActive = (id: string, href?: string) => {
    if (id === "settings") {
      return pathname === "/settings";
    }
    return href ? isRouteActive(href) : false;
  };

  const { resolvedTheme } = useTheme();
  const isDark =
    resolvedTheme
      ? resolvedTheme === "dark"
      : typeof document !== "undefined" &&
        (document.documentElement.getAttribute("data-theme") === "dark" ||
          (!document.documentElement.getAttribute("data-theme") &&
            window.matchMedia?.("(prefers-color-scheme: dark)")?.matches));
  const backgroundImage = useCustomizationStore(
    (state) => state.backgroundImage,
  );
  const sidebarConfig = useCustomizationStore((state) => state.sidebar);
  const hasCustomBg = Boolean(backgroundImage && isDark);


  const renderNavItems = () =>
    sidebarNavItems
      .filter((item) => item.id !== "settings")
      .map((item) => {
        const active = isItemActive(item.id, item.href);
        const Icon = item.Icon;
        const tooltipLabel =
          t(`common.sidebar.${item.id}`) || item.label || "Biblioteca";

        const itemContent = (
          <Link
            key={item.id}
            to={item.href!}
            aria-current={active ? "page" : undefined}
            className={`group relative flex items-center ${
              isExpanded ? "justify-start gap-[12px] px-3.5" : "justify-center"
            } w-full h-[44px] rounded-xl cursor-pointer active:scale-[0.97] transition-all duration-150 ${
              active
                ? "spoplayer-active-indicator bg-[var(--accent-primary,#d4a373)]/15 text-[var(--accent-primary,#d4a373)] font-semibold border border-[var(--accent-primary,#d4a373)]/30 shadow-[0_0_15px_var(--bg-toolbox-active)]"
                : "bg-transparent text-text-secondary hover:text-text-primary hover:bg-white/[0.05]"
            }`}
          >
            <Icon
              size={24}
              className={`shrink-0 transition-colors duration-150 ${
                active
                  ? "text-[var(--accent-primary,#d4a373)]"
                  : "text-text-secondary group-hover:text-text-primary"
              }`}
            />
            {isExpanded && (
              <span className="text-[14px] font-medium truncate select-none">
                {tooltipLabel}
              </span>
            )}
          </Link>
        );

        if (isExpanded) {
          return itemContent;
        }

        return (
          <Tooltip
            key={item.id}
            content={tooltipLabel}
            side="right"
            sideOffset={12}
          >
            {itemContent}
          </Tooltip>
        );
      });

  const renderActionButtons = () => {
    const createBtn = (
      <button
        type="button"
        onClick={() => openCreatePlaylist()}
        className={`group relative flex items-center ${
          isExpanded ? "justify-start gap-[12px] px-3 py-[7px] h-auto" : "justify-center h-[44px]"
        } w-full rounded-xl bg-transparent border-0 cursor-pointer active:scale-[0.97] transition-all duration-150 text-text-secondary hover:text-[var(--accent-primary,#d4a373)] hover:bg-[var(--accent-primary,#d4a373)]/10`}
      >
        <div
          className={`shrink-0 flex items-center justify-center ${
            isExpanded
              ? "w-[32px] h-[32px] rounded-lg bg-[var(--accent-primary,#d4a373)]/15 text-[var(--accent-primary,#d4a373)] group-hover:bg-[var(--accent-primary,#d4a373)] group-hover:text-black shadow-[0_0_10px_var(--bg-toolbox-active)]"
              : ""
          } transition-all duration-150`}
        >
          <AddLine
            size={isExpanded ? 18 : 24}
            className={`transition-colors duration-150 ${
              isExpanded
                ? ""
                : "text-text-secondary group-hover:text-[var(--accent-primary,#d4a373)]"
            }`}
          />
        </div>
        {isExpanded && (
          <div className="flex flex-col text-left overflow-hidden min-w-0">
            <span className="text-[13px] font-semibold text-text-primary group-hover:text-[var(--accent-primary,#d4a373)] truncate select-none transition-colors">
              {t("common.sidebar.create_playlist") || "Crear playlist"}
            </span>
            <span className="text-[11px] text-text-tertiary truncate select-none">
              {t("common.sidebar.create_playlist_desc") || "Crea una lista desde cero"}
            </span>
          </div>
        )}
      </button>
    );

    const importBtn = (
      <button
        type="button"
        onClick={() => openImportPlaylist()}
        className={`group relative flex items-center ${
          isExpanded ? "justify-start gap-[12px] px-3 py-[7px] h-auto" : "justify-center h-[44px]"
        } w-full rounded-xl bg-transparent border-0 cursor-pointer active:scale-[0.97] transition-all duration-150 text-text-secondary hover:text-[var(--accent-primary,#d4a373)] hover:bg-[var(--accent-primary,#d4a373)]/10`}
      >
        <div
          className={`shrink-0 flex items-center justify-center ${
            isExpanded
              ? "w-[32px] h-[32px] rounded-lg bg-white/[0.06] text-text-secondary group-hover:bg-[var(--accent-primary,#d4a373)]/20 group-hover:text-[var(--accent-primary,#d4a373)]"
              : ""
          } transition-all duration-150`}
        >
          <LinkLine
            size={isExpanded ? 18 : 24}
            className={`transition-colors duration-150 ${
              isExpanded
                ? ""
                : "text-text-secondary group-hover:text-[var(--accent-primary,#d4a373)]"
            }`}
          />
        </div>
        {isExpanded && (
          <div className="flex flex-col text-left overflow-hidden min-w-0">
            <span className="text-[13px] font-semibold text-text-primary group-hover:text-[var(--accent-primary,#d4a373)] truncate select-none transition-colors">
              {t("common.sidebar.import_playlist") || "Importar desde otra app"}
            </span>
            <span className="text-[11px] text-text-tertiary truncate select-none">
              {t("common.sidebar.import_playlist_desc") || "Spotify, YouTube, etc."}
            </span>
          </div>
        )}
      </button>
    );

    if (isExpanded) {
      return (
        <div className="flex flex-col gap-[4px] pt-[2px]">
          {createBtn}
          {importBtn}
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-[8px] pt-[2px]">
        <Tooltip
          content="Crear playlist: Crea una lista desde cero"
          side="right"
          sideOffset={12}
        >
          {createBtn}
        </Tooltip>
        <Tooltip
          content="Importar desde otra app: Spotify, YouTube, etc."
          side="right"
          sideOffset={12}
        >
          {importBtn}
        </Tooltip>
      </div>
    );
  };

  return (
    <aside className="h-full">
      <div
        className={`spoplayer-sidebar h-full w-full ${
          isEdgeToEdge ? "rounded-l-none" : "rounded-l-xl"
        } rounded-r-sm bg-[var(--surface-sidebar,#0e0e10)] border-r border-[var(--theme-border,rgba(212,163,115,0.15))] flex flex-col overflow-hidden transition-all duration-300 ease-in-out shadow-2xl`}
      >
        {/* 1. Header con Logo clicable que lleva a Inicio + Nombre SpoPlayer en verde Esmeralda brilloso */}
        <div
          className={`flex items-center pt-[18px] pb-[16px] px-[14px] shrink-0 ${
            isExpanded ? "justify-start" : "justify-center"
          }`}
        >
          <Link
            to="/"
            className="flex items-center gap-[12px] no-underline group cursor-pointer overflow-hidden"
            title="SpoPlayer - Inicio"
          >
            <div className="relative w-[38px] h-[38px] shrink-0">
              <AppImage
                src={logoSrc}
                alt="SpoPlayer Logo"
                width={38}
                height={38}
                className="w-[38px] h-[38px] rounded-xl object-contain group-hover:scale-105 group-hover:brightness-110 transition-all duration-300 shrink-0 shadow-[0_0_12px_var(--border-white-alpha-33)]"
                draggable={false}
              />
            </div>
            {isExpanded && (
              <span
                style={{
                  color: accentColor,
                  filter: `drop-shadow(0 0 14px ${accentColor}55)`,
                }}
                className="font-black text-[21px] tracking-tight select-none truncate transition-colors duration-300"
              >
                SpoPlayer
              </span>
            )}
          </Link>
        </div>

        {/* 2. Botón abajo del logo y nombre, arriba de Biblioteca */}
        <div className="px-[10px] pb-[14px] shrink-0">
          {isExpanded ? (
            <button
              type="button"
              onClick={onToggleExpand}
              className="w-full flex items-center justify-start gap-[10px] px-3 h-[40px] rounded-xl bg-white/[0.04] hover:bg-[var(--accent-primary,#d4a373)]/15 text-[var(--accent-primary,#d4a373)] border border-[var(--accent-primary,#d4a373)]/30 hover:border-[var(--accent-primary,#d4a373)]/60 transition-all duration-150 cursor-pointer group active:scale-[0.97]"
              title={t("common.sidebar.collapse") || "Contraer barra lateral"}
            >
              <LayoutLeftLine
                size={20}
                className="shrink-0 text-[var(--accent-primary,#d4a373)] group-hover:scale-110 transition-transform"
              />
              <span className="text-[12px] font-semibold text-[var(--accent-primary,#d4a373)] truncate select-none">
                {t("common.sidebar.collapse") || "Contraer barra lateral"}
              </span>
            </button>
          ) : (
            <Tooltip
              content={t("common.sidebar.expand") || "Expandir barra lateral"}
              side="right"
              sideOffset={12}
            >
              <button
                type="button"
                onClick={onToggleExpand}
                className="w-full flex items-center justify-center h-[40px] rounded-xl bg-white/[0.04] hover:bg-[var(--accent-primary,#d4a373)]/15 text-[var(--accent-primary,#d4a373)] border border-[var(--accent-primary,#d4a373)]/30 hover:border-[var(--accent-primary,#d4a373)]/60 transition-all duration-150 cursor-pointer group active:scale-[0.97]"
                title={t("common.sidebar.expand") || "Expandir barra lateral"}
              >
                <LayoutLeftLine
                  size={20}
                  className="shrink-0 text-[var(--accent-primary,#d4a373)] group-hover:scale-110 transition-transform"
                />
              </button>
            </Tooltip>
          )}
        </div>

        {/* 3. Navegación principal, Acciones, Acceso Rápido y Playlists */}
        <nav className="relative flex-1 flex flex-col gap-[6px] px-[10px] pt-[2px] overflow-y-auto no-scrollbar pb-3">
          {renderNavItems()}
          <div className="spoplayer-sidebar-divider my-[2px] h-[1px] bg-white/[0.08] mx-[4px]" />
          {renderActionButtons()}

          {/* ── ACCESO RÁPIDO: Mis Me Gustas ── */}
          <div className="my-[3px] h-[1px] bg-white/[0.08] mx-[4px]" />
          <div className="flex flex-col gap-[2px]">
            {isExpanded && (
              <div className="px-3 pt-1 pb-1 text-[10.5px] font-bold text-text-tertiary tracking-wider uppercase select-none">
                Acceso rápido
              </div>
            )}
            {(() => {
              const likesContent = (
                <Link
                  to="/library/playlist?id=likes"
                  aria-current={isLikesActive ? "page" : undefined}
                  onDragOver={(e) => {
                    if (e.dataTransfer.types.includes("application/x-spoplayer-track")) {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = "copy";
                      if (dragOverTargetId !== "likes") setDragOverTargetId("likes");
                    }
                  }}
                  onDragLeave={() => {
                    if (dragOverTargetId === "likes") setDragOverTargetId(null);
                  }}
                  onDrop={(e) => void handleTrackDropOnTarget("likes", "Mis Me Gustas", e)}
                  className={`group relative flex items-center ${
                    isExpanded ? "justify-start gap-[12px] px-3.5 h-[42px]" : "justify-center h-[44px]"
                  } w-full rounded-xl cursor-pointer active:scale-[0.97] transition-all duration-150 ${
                    dragOverTargetId === "likes"
                      ? "bg-[var(--accent-primary,#00f59b)]/25 border border-dashed border-[var(--accent-primary,#00f59b)] scale-[1.02]"
                      : isLikesActive
                        ? "spoplayer-active-indicator bg-[var(--accent-primary,#d4a373)]/15 text-[var(--accent-primary,#d4a373)] font-semibold border border-[var(--accent-primary,#d4a373)]/30 shadow-[0_0_15px_var(--bg-toolbox-active)]"
                        : "bg-transparent text-text-secondary hover:text-text-primary hover:bg-white/[0.05]"
                  }`}
                >
                  <div
                    className={`shrink-0 flex items-center justify-center ${
                      isExpanded
                        ? "w-[28px] h-[28px] rounded-lg bg-gradient-to-br from-[var(--accent-primary,#d4a373)] to-[var(--accent-secondary,#e6c594)] text-black shadow-[0_0_10px_var(--bg-toolbox-active)]"
                        : ""
                    }`}
                  >
                    <HeartFill
                      size={isExpanded ? 16 : 22}
                      className={
                        isExpanded
                          ? "text-black"
                          : isLikesActive
                            ? "text-[var(--accent-primary,#d4a373)]"
                            : "text-[var(--accent-primary,#d4a373)] group-hover:scale-110 transition-transform"
                      }
                    />
                  </div>
                  {isExpanded && (
                    <div className="flex flex-col text-left overflow-hidden min-w-0">
                      <span className="text-[13px] font-semibold text-text-primary group-hover:text-[var(--accent-primary,#d4a373)] truncate select-none transition-colors">
                        {t("common.sidebar.likes") || "Mis Me Gustas"}
                      </span>
                      <span className="text-[11px] text-text-tertiary truncate select-none">
                        {likedCount !== undefined
                          ? `${likedCount} ${likedCount === 1 ? t("common.song") || "canción" : t("common.songs") || "canciones"}`
                          : (t("common.sidebar.favorites") || "Favoritos")}
                      </span>
                    </div>
                  )}
                </Link>
              );

              if (isExpanded) return likesContent;

              return (
                <Tooltip
                  content={`${t("common.sidebar.likes") || "Mis Me Gustas"}${likedCount !== undefined ? ` (${likedCount})` : ""}`}
                  side="right"
                  sideOffset={12}
                >
                  {likesContent}
                </Tooltip>
              );
            })()}
          </div>

          {/* ── HECHAS EN LA APP ── */}
          <div className="my-[3px] h-[1px] bg-white/[0.08] mx-[4px]" />
          <div className="flex flex-col gap-[2px]">
            {isExpanded && (
              <div className="px-3 pt-1 pb-1 text-[10.5px] font-bold text-text-tertiary tracking-wider uppercase select-none">
                {t("common.sidebar.created_in_app") || "Hechas en la app"}
              </div>
            )}
            {appPlaylists.length === 0 ? (
              isExpanded && (
                <div className="px-3.5 py-1 text-[11.5px] text-text-tertiary select-none italic">
                  {t("common.sidebar.empty_created") || "Sin playlists creadas"}
                </div>
              )
            ) : (
              appPlaylists.map((pl) => {
                const active = isItemHrefActive(pl.href);
                const countText = `${pl.trackCount} ${pl.trackCount === 1 ? t("common.song") || "canción" : t("common.songs") || "canciones"}`;
                const item = (
                  <Link
                    key={pl.id}
                    to={pl.href}
                    aria-current={active ? "page" : undefined}
                    onDragOver={(e) => {
                      if (e.dataTransfer.types.includes("application/x-spoplayer-track")) {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = "copy";
                        if (dragOverTargetId !== pl.id) setDragOverTargetId(pl.id);
                      }
                    }}
                    onDragLeave={() => {
                      if (dragOverTargetId === pl.id) setDragOverTargetId(null);
                    }}
                    onDrop={(e) => void handleTrackDropOnTarget(pl.id, pl.title, e)}
                    className={`group relative flex items-center ${
                      isExpanded ? "justify-start gap-[10px] px-3 h-[38px]" : "justify-center h-[42px]"
                    } w-full rounded-xl cursor-pointer active:scale-[0.97] transition-all duration-150 ${
                      dragOverTargetId === pl.id
                        ? "bg-[var(--accent-primary,#00f59b)]/25 border border-dashed border-[var(--accent-primary,#00f59b)] scale-[1.02]"
                        : active
                          ? "spoplayer-active-indicator bg-[var(--accent-primary,#d4a373)]/15 text-[var(--accent-primary,#d4a373)] font-semibold border border-[var(--accent-primary,#d4a373)]/30 shadow-[0_0_15px_var(--bg-toolbox-active)]"
                          : "bg-transparent text-text-secondary hover:text-text-primary hover:bg-white/[0.05]"
                    }`}
                  >
                    <div className="shrink-0 flex items-center justify-center w-[26px] h-[26px] rounded-md overflow-hidden bg-white/[0.06]">
                      {pl.coverUrl ? (
                        <CoverImage src={pl.coverUrl} alt={pl.title} className="w-full h-full object-cover" />
                      ) : (
                        <PlaylistFill size={15} className={active ? "text-[var(--accent-primary,#d4a373)]" : "text-text-tertiary group-hover:text-text-primary"} />
                      )}
                    </div>
                    {isExpanded && (
                      <div className="flex flex-col text-left overflow-hidden min-w-0">
                        <span className="text-[12.5px] font-medium text-text-primary group-hover:text-[var(--accent-primary,#d4a373)] truncate select-none transition-colors">
                          {pl.title}
                        </span>
                        <span className="text-[10.5px] text-text-tertiary truncate select-none">
                          {countText}
                        </span>
                      </div>
                    )}
                  </Link>
                );

                if (isExpanded) return item;

                return (
                  <Tooltip key={pl.id} content={`${pl.title} (${countText})`} side="right" sideOffset={12}>
                    {item}
                  </Tooltip>
                );
              })
            )}
          </div>

          {/* ── IMPORTADAS DESDE OTRA APP ── */}
          <div className="my-[3px] h-[1px] bg-white/[0.08] mx-[4px]" />
          <div className="flex flex-col gap-[2px]">
            {isExpanded && (
              <div className="px-3 pt-1 pb-1 text-[10.5px] font-bold text-text-tertiary tracking-wider uppercase select-none">
                {t("common.sidebar.imported_playlists") || "Importadas desde otra app"}
              </div>
            )}
            {importedPlaylists.length === 0 ? (
              isExpanded && (
                <div className="px-3.5 py-1 text-[11.5px] text-text-tertiary select-none italic">
                  {t("common.sidebar.empty_imported") || "Sin playlists importadas"}
                </div>
              )
            ) : (
              importedPlaylists.map((pl) => {
                const active = isItemHrefActive(pl.href);
                const countText = pl.trackCount
                  ? `${pl.trackCount} ${pl.trackCount === 1 ? t("common.song") || "canción" : t("common.songs") || "canciones"} • ${t("common.sidebar.imported") || "Importada"}`
                  : (t("common.sidebar.imported") || "Importada");
                const item = (
                  <Link
                    key={pl.id}
                    to={pl.href}
                    aria-current={active ? "page" : undefined}
                    onDragOver={(e) => {
                      if (e.dataTransfer.types.includes("application/x-spoplayer-track")) {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = "copy";
                        if (dragOverTargetId !== pl.id) setDragOverTargetId(pl.id);
                      }
                    }}
                    onDragLeave={() => {
                      if (dragOverTargetId === pl.id) setDragOverTargetId(null);
                    }}
                    onDrop={(e) => void handleTrackDropOnTarget(pl.id, pl.title, e)}
                    className={`group relative flex items-center ${
                      isExpanded ? "justify-start gap-[10px] px-3 h-[38px]" : "justify-center h-[42px]"
                    } w-full rounded-xl cursor-pointer active:scale-[0.97] transition-all duration-150 ${
                      dragOverTargetId === pl.id
                        ? "bg-[var(--accent-primary,#00f59b)]/25 border border-dashed border-[var(--accent-primary,#00f59b)] scale-[1.02]"
                        : active
                          ? "spoplayer-active-indicator bg-[var(--accent-primary,#d4a373)]/15 text-[var(--accent-primary,#d4a373)] font-semibold border border-[var(--accent-primary,#d4a373)]/30 shadow-[0_0_15px_var(--bg-toolbox-active)]"
                          : "bg-transparent text-text-secondary hover:text-text-primary hover:bg-white/[0.05]"
                    }`}
                  >
                    <div className="shrink-0 flex items-center justify-center w-[26px] h-[26px] rounded-md overflow-hidden bg-white/[0.06]">
                      {pl.coverUrl ? (
                        <CoverImage src={pl.coverUrl} alt={pl.title} className="w-full h-full object-cover" />
                      ) : (
                        <LinkLine size={15} className={active ? "text-[var(--accent-primary,#d4a373)]" : "text-[var(--accent-primary,#d4a373)]/70"} />
                      )}
                    </div>
                    {isExpanded && (
                      <div className="flex flex-col text-left overflow-hidden min-w-0">
                        <span className="text-[12.5px] font-medium text-text-primary group-hover:text-[var(--accent-primary,#d4a373)] truncate select-none transition-colors">
                          {pl.title}
                        </span>
                        <span className="text-[10.5px] text-text-tertiary truncate select-none">
                          {countText}
                        </span>
                      </div>
                    )}
                  </Link>
                );

                if (isExpanded) return item;

                return (
                  <Tooltip key={pl.id} content={`${pl.title} (${t("common.sidebar.imported") || "Importada"})`} side="right" sideOffset={12}>
                    {item}
                  </Tooltip>
                );
              })
            )}
          </div>
        </nav>
        {isExpanded ? (
          <div className="px-3 pb-3 pt-1.5 border-t border-white/[0.06] shrink-0">
            <Link
              to="/settings?tab=About"
              title="Conocer más sobre Code IA y los creadores de SpoPlayer"
              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/[0.025] hover:bg-white/[0.06] border border-white/[0.05] hover:border-indigo-400/35 text-[11px] text-white/60 hover:text-white transition-all no-underline"
            >
              <span className="inline-flex items-center gap-1.5 truncate font-semibold">
                <span>Code</span>
                <span className="rounded border border-indigo-400/50 bg-[#0d1326] px-1 py-0 text-[9px] font-extrabold text-cyan-300 leading-tight">
                  IA
                </span>
              </span>
              <span className="font-mono text-[10px] text-white/40 shrink-0">
                v{APP_VERSION}
              </span>
            </Link>
          </div>
        ) : (
          <div className="pb-4" />
        )}
      </div>
    </aside>
  );
}

export default memo(Sidebar);
