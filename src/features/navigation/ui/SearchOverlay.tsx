import { useEffect, useMemo, useState, type RefObject } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Search3Line,
  CloseCircleFill,
  GridFill,
  Music2Fill,
  User2Fill,
  AlbumFill,
  PlaylistFill,
  SparklesLine,
} from "@mingcute/react";
import SearchResultsList from "@/features/search/ui/SearchResultsList";
import { SearchHistoryList } from "@/features/search";
import type { SearchHistoryItem } from "@/features/search/store/searchHistoryStore";
import { useTranslation } from "@/languages";
import {
  useEffectiveLayoutId,
  useCustomizationStore,
} from "@/features/settings/store/customizationStore";
import { applySessionProfile } from "@/features/settings/lib/sessionPresets";
import { playerEngine, usePlayerStore } from "@/features/player";
import { sleepTimerManager } from "@/features/player/engine/sleepTimer";
import { useModalStore } from "@/features/library";
import { useToast } from "@/shared/ui";

export type SearchFilterKey = "all" | "tracks" | "artists" | "albums" | "playlists";

export interface SearchOverlayProps {
  searchOpen: boolean;
  searchPopupRef: RefObject<HTMLDivElement | null>;
  searchInputRef: RefObject<HTMLInputElement | null>;
  searchScrollRef: RefObject<HTMLDivElement | null>;
  leftOffset: number;
  edgeGap: number;
  searchLoading: boolean;
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  onSubmitSearch: (query: string) => void;
  onRunSearchNow: () => void;
  hasSearchQuery: boolean;
  filterKeys: readonly SearchFilterKey[];
  filterLabels: Record<SearchFilterKey, string>;
  activeFilter: SearchFilterKey;
  onSelectFilter: (filter: SearchFilterKey) => void;
  isSearchEmpty: boolean;
  searchResults: any[];
  isArtistSearchFilter: boolean;
  isPlaylistSearchFilter: boolean;
  onPlayFromSearch: (item: any) => void;
  onNavigateItem: (item: any) => void;
  onScrollMaskUpdate: () => void;
  searchScrollMask: string;
  partialWarning?: string;
  historyItems: SearchHistoryItem[];
  onSelectHistoryQuery: (query: string) => void;
  onCloseSearch?: () => void;
}

interface PaletteCommand {
  id: string;
  label: string;
  category: string;
  keywords: string;
  run: () => void;
}

/**
 * Floating global search island with filter pills, live results, and recent history.
 */
export default function SearchOverlay({
  searchOpen,
  searchPopupRef,
  searchInputRef,
  searchScrollRef,
  leftOffset,
  edgeGap,
  searchLoading,
  searchQuery,
  onSearchQueryChange,
  onSubmitSearch,
  onRunSearchNow,
  hasSearchQuery,
  filterKeys,
  filterLabels,
  activeFilter,
  onSelectFilter,
  isSearchEmpty,
  searchResults,
  isArtistSearchFilter,
  isPlaylistSearchFilter,
  onPlayFromSearch,
  onNavigateItem,
  onScrollMaskUpdate,
  searchScrollMask,
  partialWarning,
  historyItems,
  onSelectHistoryQuery,
  onCloseSearch,
}: SearchOverlayProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const themeId = useEffectiveLayoutId();
  const [commandMode, setCommandMode] = useState(false);
  const [selectedCmdIdx, setSelectedCmdIdx] = useState(0);

  const isCommandActive = commandMode || searchQuery.trimStart().startsWith(">");
  const commandQuery = searchQuery.trimStart().startsWith(">")
    ? searchQuery.trimStart().slice(1).trim().toLowerCase()
    : isCommandActive
      ? searchQuery.trim().toLowerCase()
      : "";

  const commands = useMemo<PaletteCommand[]>(() => [
    {
      id: "cmd-home",
      label: "Ir a Inicio",
      category: "Navegación",
      keywords: "inicio home explorar",
      run: () => navigate("/"),
    },
    {
      id: "cmd-library",
      label: "Ir a Biblioteca",
      category: "Navegación",
      keywords: "biblioteca library playlists descargas",
      run: () => navigate("/library"),
    },
    {
      id: "cmd-likes",
      label: "Abrir Mis Me Gustas",
      category: "Navegación",
      keywords: "likes favoritos canciones me gusta",
      run: () => navigate("/library/playlist?id=likes"),
    },
    {
      id: "cmd-settings-appearance",
      label: "Abrir Ajustes de Apariencia",
      category: "Navegación",
      keywords: "ajustes settings apariencia tema fuentes",
      run: () => navigate("/settings?tab=Appearance"),
    },
    {
      id: "cmd-settings-about",
      label: "Acerca de Code IA & Creadores",
      category: "Navegación",
      keywords: "code ia empresa creadores origen quienes somos github",
      run: () => navigate("/settings?tab=About"),
    },
    {
      id: "cmd-profile-night",
      label: "Activar Modo Noche (OLED · 30 min · Calidez)",
      category: "Ambientes",
      keywords: "noche night oled dormir calidez",
      run: () => {
        const p = applySessionProfile("night");
        toast(`${p.label} activado`, "success", { description: p.description });
      },
    },
    {
      id: "cmd-profile-focus",
      label: "Activar Modo Enfoque (Compacto · Ligero)",
      category: "Ambientes",
      keywords: "enfoque focus estudio compacto",
      run: () => {
        const p = applySessionProfile("focus");
        toast(`${p.label} activado`, "success", { description: p.description });
      },
    },
    {
      id: "cmd-profile-studio",
      label: "Activar Estudio Hi-Fi (EQ · Audio 3D)",
      category: "Ambientes",
      keywords: "estudio hifi eq espacial",
      run: () => {
        const p = applySessionProfile("studio");
        toast(`${p.label} activado`, "success", { description: p.description });
      },
    },
    {
      id: "cmd-tone-oled",
      label: "Cambiar superficie a Negro OLED Puro",
      category: "Apariencia",
      keywords: "negro oled oscuro tono",
      run: () => {
        useCustomizationStore.getState().setDarkTone("oled");
        toast("Tono Negro OLED Puro aplicado", "success");
      },
    },
    {
      id: "cmd-tone-slate",
      label: "Cambiar superficie a Pizarra Suave",
      category: "Apariencia",
      keywords: "pizarra slate oscuro tono",
      run: () => {
        useCustomizationStore.getState().setDarkTone("slate");
        toast("Tono Pizarra Suave aplicado", "success");
      },
    },
    {
      id: "cmd-low-power",
      label: "Alternar Modo Bajo Consumo visual",
      category: "Rendimiento",
      keywords: "bajo consumo rendimiento gpu animaciones",
      run: () => {
        const cur = useCustomizationStore.getState().lowPowerVisuals;
        useCustomizationStore.getState().setLowPowerVisuals(!cur);
        toast(!cur ? "Bajo consumo visual activado" : "Efectos visuales restaurados", "info");
      },
    },
    {
      id: "cmd-eq",
      label: "Abrir Ecualizador",
      category: "Audio",
      keywords: "ecualizador eq audio frecuencias",
      run: () => useModalStore.getState().openEqualizer(),
    },
    {
      id: "cmd-zen",
      label: "Abrir Visualizador Zen",
      category: "Audio",
      keywords: "zen visualizador pantalla",
      run: () => useModalStore.getState().openZenVisualizer(),
    },
    {
      id: "cmd-stats",
      label: "Abrir Estadísticas de escucha",
      category: "Audio",
      keywords: "estadisticas stats capsula",
      run: () => useModalStore.getState().openStats(),
    },
    {
      id: "cmd-sleep-30",
      label: "Temporizador de sueño: 30 minutos",
      category: "Audio",
      keywords: "temporizador sleep timer 30 minutos",
      run: () => {
        sleepTimerManager.setTimer(30);
        toast("Temporizador de sueño activado (30 min)", "success");
      },
    },
    {
      id: "cmd-autoradio",
      label: "Alternar Auto-Radio continua",
      category: "Reproductor",
      keywords: "radio autoplay continua similares cola",
      run: () => {
        const st = usePlayerStore.getState();
        const next = !st.autoplaySimilar;
        st.setAutoplaySimilar(next);
        toast(next ? "Auto-Radio continua activada" : "Auto-Radio continua desactivada", "info");
      },
    },
    {
      id: "cmd-reset-speed",
      label: "Restablecer velocidad y tono (1.0x)",
      category: "Reproductor",
      keywords: "velocidad pitch reset 1.0x",
      run: () => {
        playerEngine.resetSpeedAndPitch();
        toast("Velocidad y tono restablecidos a 1.0x", "info");
      },
    },
  ], [navigate, toast]);

  const filteredCommands = useMemo(() => {
    if (!commandQuery) return commands;
    return commands.filter(
      (cmd) =>
        cmd.label.toLowerCase().includes(commandQuery) ||
        cmd.category.toLowerCase().includes(commandQuery) ||
        cmd.keywords.toLowerCase().includes(commandQuery),
    );
  }, [commands, commandQuery]);

  useEffect(() => {
    if (!searchOpen) {
      setCommandMode(false);
      setSelectedCmdIdx(0);
    }
  }, [searchOpen]);

  useEffect(() => {
    setSelectedCmdIdx(0);
  }, [commandQuery, isCommandActive]);

  const executeCommand = (cmd: PaletteCommand) => {
    onCloseSearch?.();
    onSearchQueryChange("");
    setCommandMode(false);
    cmd.run();
  };

  const queryPrefix =
    themeId === "nocturne-vinyl"
      ? "CAT."
      : themeId === "cosmos"
        ? "SYS://"
        : themeId === "nebula"
          ? "✦"
          : themeId === "initial-d"
            ? "ECU>"
            : themeId === "neo-tokyo"
              ? ">_"
              : "";

  return (
    <AnimatePresence>
      {searchOpen && (
        <motion.div
          key="search-popup-wrapper"
          ref={searchPopupRef}
          initial={{ opacity: 0, y: -12, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -12, scale: 0.99 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="absolute right-0 z-[60] flex flex-col items-center pointer-events-none pt-[56px]"
          style={{
            left: leftOffset,
            right: edgeGap,
            top: 12,
          }}
        >
          {/* 1. Search Input Island */}
          <div className="spoplayer-search-modal w-[min(660px,calc(100vw-72px))] h-[54px] rounded-[8px] pointer-events-auto flex items-center px-[18px] gap-[14px] bg-bg-panel/95 border border-border-primary/50 backdrop-blur-2xl">
            <span className="shrink-0 flex items-center justify-center text-text-tertiary">
              <AnimatePresence mode="wait" initial={false}>
                {searchLoading ? (
                  <motion.span
                    key="loader"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.1 }}
                    className="inline-block h-[17px] w-[17px] rounded-full border-[1.5px] border-text-secondary border-t-transparent animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <motion.span
                    key="icon"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.1 }}
                    className="inline-flex text-text-tertiary"
                  >
                    <Search3Line size={19} />
                  </motion.span>
                )}
              </AnimatePresence>
            </span>

            <span className="shrink-0 text-[11px] font-mono font-bold text-[var(--accent-primary,#d4a373)]/80 select-none">
              {queryPrefix}
            </span>

            <input
              ref={searchInputRef}
              type="text"
              placeholder={
                isCommandActive
                  ? "Escribe una acción (ej. oled, noche, eq, inicio)..."
                  : `${t("common.search")} (o escribe > para comandos)`
              }
              autoFocus
              value={searchQuery}
              onChange={(event) => onSearchQueryChange(event.target.value)}
              onKeyDown={(event) => {
                if (isCommandActive) {
                  if (event.key === "ArrowDown") {
                    event.preventDefault();
                    setSelectedCmdIdx((i) => Math.min(filteredCommands.length - 1, i + 1));
                    return;
                  }
                  if (event.key === "ArrowUp") {
                    event.preventDefault();
                    setSelectedCmdIdx((i) => Math.max(0, i - 1));
                    return;
                  }
                  if (event.key === "Enter" && filteredCommands[selectedCmdIdx]) {
                    event.preventDefault();
                    executeCommand(filteredCommands[selectedCmdIdx]);
                    return;
                  }
                }
                if (event.key === "Enter") {
                  event.preventDefault();
                  onSubmitSearch(searchQuery);
                  onRunSearchNow();
                }
              }}
              className="w-full flex-1 bg-transparent border-none outline-none text-text-primary text-[16px] placeholder:text-text-tertiary font-[400] tracking-tight"
              style={{
                fontFamily: "var(--font-inter), sans-serif",
                lineHeight: "1.2",
              }}
            />

            <button
              type="button"
              onClick={() => {
                setCommandMode((m) => !m);
                searchInputRef.current?.focus();
              }}
              className={`shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                isCommandActive
                  ? "bg-[var(--accent-primary,#00f59b)] text-[var(--btn-primary-text,#05120a)] border-transparent"
                  : "bg-white/[0.04] text-text-secondary hover:text-text-primary border-white/10"
              }`}
              title="Cambiar entre Búsqueda y Paleta de Comandos (>)"
            >
              <SparklesLine size={12} />
              <span>Comandos</span>
            </button>

            <AnimatePresence>
              {searchQuery.length > 0 && (
                <motion.button
                  key="clear-btn"
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  transition={{ duration: 0.12 }}
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    onSearchQueryChange("");
                    searchInputRef.current?.focus();
                  }}
                  className="shrink-0 text-text-tertiary hover:text-text-primary transition-colors border-none bg-transparent p-0 flex items-center justify-center cursor-pointer"
                >
                  <CloseCircleFill size={18} />
                </motion.button>
              )}
            </AnimatePresence>
          </div>

          <AnimatePresence mode="wait">
            {isCommandActive ? (
              <motion.div
                key="command-palette-island"
                initial={{ opacity: 0, y: -6, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.99 }}
                transition={{ duration: 0.1, ease: [0.16, 1, 0.3, 1] }}
                className="w-[min(660px,calc(100vw-72px))] mt-[8px] max-h-[440px] rounded-[8px] pointer-events-auto flex flex-col overflow-hidden bg-bg-panel/95 border border-border-primary/50 backdrop-blur-2xl"
              >
                <div className="px-4 py-2 border-b border-white/[0.07] flex items-center justify-between text-[11px] text-text-tertiary">
                  <span>Paleta de Comandos rápida</span>
                  <span className="font-mono">↑↓ navegar · Enter ejecutar</span>
                </div>
                <div className="overflow-y-auto p-2 flex flex-col gap-1">
                  {filteredCommands.length === 0 ? (
                    <div className="py-8 text-center text-[13px] text-text-tertiary">
                      Sin comandos que coincidan con "{commandQuery}".
                    </div>
                  ) : (
                    filteredCommands.map((cmd, idx) => {
                      const active = idx === selectedCmdIdx;
                      return (
                        <button
                          key={cmd.id}
                          type="button"
                          onMouseEnter={() => setSelectedCmdIdx(idx)}
                          onClick={() => executeCommand(cmd)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-left transition-colors cursor-pointer border ${
                            active
                              ? "bg-[var(--accent-primary,#00f59b)]/15 border-[var(--accent-primary,#00f59b)]/40 text-text-primary"
                              : "bg-transparent border-transparent text-text-secondary hover:bg-white/[0.04]"
                          }`}
                        >
                          <span className="text-[13px] font-medium truncate">{cmd.label}</span>
                          <span className="text-[10.5px] font-mono px-2 py-0.5 rounded bg-white/[0.05] text-text-tertiary shrink-0 ml-2">
                            {cmd.category}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </motion.div>
            ) : hasSearchQuery ? (
              <motion.div
                key="search-results-island"
                initial={{ opacity: 0, y: -6, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.99 }}
                transition={{ duration: 0.1, ease: [0.16, 1, 0.3, 1] }}
                className="spoplayer-search-results w-[min(660px,calc(100vw-72px))] mt-[8px] max-h-[500px] h-[500px] rounded-[8px] pointer-events-auto flex flex-col overflow-hidden bg-bg-panel/95 border border-border-primary/50 backdrop-blur-2xl"
              >
                <div className="flex gap-[6px] px-[14px] pt-[12px] pb-[6px] shrink-0 overflow-x-auto">
                  {filterKeys.map((key) => {
                    const label = filterLabels[key];
                    const isActive = activeFilter === key;
                    let Icon = GridFill;
                    if (key === "tracks") Icon = Music2Fill;
                    else if (key === "artists") Icon = User2Fill;
                    else if (key === "albums") Icon = AlbumFill;
                    else if (key === "playlists") Icon = PlaylistFill;

                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => onSelectFilter(key)}
                        className={`
                          relative flex items-center gap-[7px] px-[13px] py-[7px] rounded-[6px] text-[13.5px] font-normal transition-colors border-none bg-transparent cursor-pointer select-none shrink-0
                          ${
                            isActive
                              ? "text-text-primary font-medium"
                              : "text-text-secondary hover:text-text-primary hover:bg-border-alpha-14"
                          }
                        `}
                        style={{
                          fontFamily: "var(--font-inter), sans-serif",
                          lineHeight: "1.2",
                        }}
                      >
                        {isActive && (
                          <motion.div
                            layoutId="activeFilterPill"
                            className="absolute inset-0 rounded-[6px] bg-border-alpha-14 pointer-events-none z-0"
                            transition={{
                              type: "spring",
                              stiffness: 450,
                              damping: 35,
                            }}
                          />
                        )}
                        <span className="relative z-[1] flex items-center gap-[7px]">
                          <Icon size={15} />
                          <span>{label}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="relative flex-1 min-h-0 overflow-hidden">
                  <AnimatePresence mode="wait">
                    {isSearchEmpty ? (
                      <motion.div
                        key="search-empty"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.08 }}
                        className="flex h-full flex-col items-center justify-center gap-[6px] px-[20px] text-center"
                      >
                        <p
                          className="m-0 text-[14px] text-text-primary font-medium"
                          style={{ fontFamily: "var(--font-inter), sans-serif" }}
                        >
                          {t("common.no_results")}
                        </p>
                        <p
                          className="m-0 text-[12px] text-text-tertiary"
                          style={{ fontFamily: "var(--font-inter), sans-serif" }}
                        >
                          {t("common.try_another_search")}
                        </p>
                      </motion.div>
                    ) : searchResults.length > 0 ? (
                      <motion.div
                        key={`search-results-${activeFilter}`}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.08 }}
                        className="h-full w-full"
                      >
                        <SearchResultsList
                          items={searchResults}
                          isArtistSearchFilter={isArtistSearchFilter}
                          isPlaylistSearchFilter={isPlaylistSearchFilter}
                          onPlayFromSearch={onPlayFromSearch}
                          onNavigateItem={onNavigateItem}
                          onScroll={onScrollMaskUpdate}
                          scrollRef={searchScrollRef}
                          maskStyle={{
                            WebkitMaskImage: searchScrollMask,
                            maskImage: searchScrollMask,
                          }}
                          partialWarning={partialWarning}
                        />
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              </motion.div>
            ) : historyItems.length > 0 ? (
              <motion.div
                key="search-history-island"
                initial={{ opacity: 0, y: -6, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.99 }}
                transition={{ duration: 0.1, ease: [0.16, 1, 0.3, 1] }}
                className="w-[min(660px,calc(100vw-72px))] mt-[8px] max-h-[480px] h-auto rounded-[8px] pointer-events-auto flex flex-col overflow-hidden bg-bg-panel/95 border border-border-primary/50 backdrop-blur-2xl"
              >
                <SearchHistoryList
                  onSelectQuery={onSelectHistoryQuery}
                  onPlayTrack={onPlayFromSearch}
                  onNavigateItem={onNavigateItem}
                  onScroll={onScrollMaskUpdate}
                  scrollRef={searchScrollRef}
                  maskStyle={{
                    WebkitMaskImage: searchScrollMask,
                    maskImage: searchScrollMask,
                  }}
                />
              </motion.div>
            ) : null}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
