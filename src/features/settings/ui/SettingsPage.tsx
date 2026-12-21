import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Search2Line,
  CloseCircleFill,
  ExitLine,
  KeyboardLine,
  CheckLine,
  Edit2Line,
  ShieldLine,
  HeartFill,
  PlaylistFill,
  CloudLine,
  CameraLine,
  PicLine,
  SparklesLine,
} from "@mingcute/react";
import {
  Play,
  Palette,
  Gallery,
  HeadphonesRound,
  Database,
  Widget5,
  User,
  MusicNote,
} from "@solar-icons/react";
import { UserAvatar } from "@/shared/ui";
import { useTranslation } from "@/languages";
import { useAuthStore } from "@/features/auth";
import { usePlaylistsList, useLikedTrackCount } from "@/features/library";
import { EditProfileModal } from "./modals/EditProfileModal";
import {
  PlaybackTab,
  ShortcutsTab,
  AppearanceTab,
  CustomizationTab,
  AudioTab,
  StorageTab,
  OverlayTab,
  AboutTab,
} from "./tabs";

export type SettingsTabId =
  | "Account"
  | "Playback"
  | "Audio"
  | "Appearance"
  | "Customization"
  | "Overlay"
  | "Shortcuts"
  | "Storage"
  | "About";

interface TabCategory {
  title: string;
  tabs: SettingsTabId[];
}

const TAB_CATEGORIES: TabCategory[] = [
  {
    title: "Mi Cuenta",
    tabs: ["Account"],
  },
  {
    title: "Reproducción & Sonido",
    tabs: ["Playback", "Audio", "Overlay"],
  },
  {
    title: "Estilo & Apariencia",
    tabs: ["Appearance", "Customization"],
  },
  {
    title: "Sistema & Accesos",
    tabs: ["Shortcuts", "Storage", "About"],
  },
];

const TAB_ICONS: Record<SettingsTabId, React.ComponentType<any>> = {
  Account: User,
  Playback: Play,
  Audio: HeadphonesRound,
  Appearance: Palette,
  Customization: Gallery,
  Overlay: Widget5,
  Shortcuts: KeyboardLine,
  Storage: Database,
  About: SparklesLine,
};

const ALL_TABS: SettingsTabId[] = [
  "Account",
  "Playback",
  "Audio",
  "Appearance",
  "Customization",
  "Overlay",
  "Shortcuts",
  "Storage",
  "About",
];

const SETTING_ITEMS: { tabId: SettingsTabId; titleKey: string; descKey?: string }[] = [
  { tabId: "Account", titleKey: "settings.account.profile_title", descKey: "settings.account.profile_desc" },
  { tabId: "Account", titleKey: "settings.account.sync_title", descKey: "settings.account.sync_desc" },
  { tabId: "Playback", titleKey: "settings.autoplay_similar.title", descKey: "settings.autoplay_similar.description" },
  { tabId: "Playback", titleKey: "settings.track_double_click.title", descKey: "settings.track_double_click.description" },
  { tabId: "Playback", titleKey: "settings.default_playback_context.title", descKey: "settings.default_playback_context.description" },
  { tabId: "Playback", titleKey: "settings.audio.pause_on_device_change.title", descKey: "settings.audio.pause_on_device_change.description" },
  { tabId: "Playback", titleKey: "settings.playback.crossfade", descKey: "settings.playback.crossfade_desc" },
  { tabId: "Audio", titleKey: "settings.audio.title", descKey: "settings.audio.description" },
  { tabId: "Audio", titleKey: "settings.connection.checks_title" },
  { tabId: "Appearance", titleKey: "settings.theme.title", descKey: "settings.theme.description" },
  { tabId: "Appearance", titleKey: "settings.appearance.theme_title", descKey: "settings.appearance.theme_desc" },
  { tabId: "Customization", titleKey: "settings.customization.blocks_title", descKey: "settings.customization.blocks_description" },
  { tabId: "Customization", titleKey: "settings.customization.reset_all", descKey: "settings.customization.reset_all_desc" },
  { tabId: "Overlay", titleKey: "settings.overlay.enabled.title", descKey: "settings.overlay.enabled.description" },
  { tabId: "Overlay", titleKey: "settings.overlay.position.title", descKey: "settings.overlay.position.description" },
  { tabId: "Overlay", titleKey: "settings.overlay.auto_show_on_minimize.title", descKey: "settings.overlay.auto_show_on_minimize.description" },
  { tabId: "Overlay", titleKey: "settings.overlay.always_on_top.title", descKey: "settings.overlay.always_on_top.description" },
  { tabId: "Shortcuts", titleKey: "settings.shortcuts.main_app_section", descKey: "settings.shortcuts.main_app_desc" },
  { tabId: "Shortcuts", titleKey: "settings.shortcuts.play_pause", descKey: "settings.shortcuts.play_pause_desc" },
  { tabId: "Shortcuts", titleKey: "settings.shortcuts.next_track", descKey: "settings.shortcuts.next_track_desc" },
  { tabId: "Storage", titleKey: "settings.storage.title", descKey: "settings.storage.description" },
  { tabId: "Storage", titleKey: "settings.storage.usage_title" },
  { tabId: "Storage", titleKey: "settings.storage.open_folder", descKey: "settings.storage.open_folder_description" },
  { tabId: "About", titleKey: "settings.about.SpoPlayer", descKey: "settings.about.tagline" },
];

export default function SettingsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  const user = useAuthStore((state) => state.user);
  const status = useAuthStore((state) => state.status);
  const logout = useAuthStore((state) => state.logout);

  const { data: playlistsData } = usePlaylistsList();
  const { data: likedCount = 0 } = useLikedTrackCount();

  const [activeTab, setActiveTab] = useState<SettingsTabId>(() => {
    const params = new URLSearchParams(location.search);
    const tabParam = params.get("tab");
    if (tabParam && ALL_TABS.includes(tabParam as SettingsTabId)) {
      return tabParam as SettingsTabId;
    }
    return "Account";
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  const displayName = user?.displayName || user?.username || "Usuario";
  const handle = user?.username ? `@${user.username}` : (user?.email ? user.email.split("@")[0] : "@usuario");
  const userBio = user?.bio || "Disfrutando de la mejor música en SpoPlayer.";

  const totalTracks = useMemo(() => {
    const list = playlistsData?.playlists ?? [];
    return list.reduce((acc, p) => acc + (p.trackCount || 0), 0);
  }, [playlistsData]);

  const playlistsCount = useMemo(() => {
    return playlistsData?.playlists?.length ?? 0;
  }, [playlistsData]);

  const tabLabels: Record<SettingsTabId, string> = {
    Account: "Cuenta & Perfil",
    Playback: "Reproducción",
    Audio: "Audio & Sonido",
    Appearance: "Apariencia",
    Customization: "Personalización",
    Overlay: "Superposición (Overlay)",
    Shortcuts: "Atajos de Teclado",
    Storage: "Caché & Almacenamiento",
    About: "Code IA & Acerca de",
  };

  const tabDescriptions: Record<SettingsTabId, string> = {
    Account: "Gestiona tu nombre, información de perfil, sesión y sincronización.",
    Playback: "Comportamiento del reproductor, mezcla continua (crossfade) y reproducción automática.",
    Audio: "Calidad de audio, ecualización, dispositivos de salida y volumen.",
    Appearance: "Idioma, fuente y tamaño de letras, distribución de secciones, rendimiento visual y densidad.",
    Customization: "Fondos de pantalla, efectos de desenfoque y opacidad de la interfaz.",
    Overlay: "Mini-reproductor flotante para ver y controlar canciones sobre otras ventanas.",
    Shortcuts: "Combinaciones de teclas para pausar, cambiar de canción o ajustar volumen rápidamente.",
    Storage: "Espacio en disco utilizado, limpieza de canciones guardadas y caché de carátulas.",
    About: "El origen de Code IA, sus creadores y la filosofía detrás de SpoPlayer.",
  };

  const matchingTabIds = useMemo(() => {
    if (!searchQuery.trim()) return null;
    const query = searchQuery.toLowerCase().trim();
    const set = new Set<SettingsTabId>();

    for (const tab of ALL_TABS) {
      if (
        tabLabels[tab].toLowerCase().includes(query) ||
        tabDescriptions[tab].toLowerCase().includes(query)
      ) {
        set.add(tab);
      }
    }

    const aboutKeywords = [
      "code ia",
      "empresa",
      "creador",
      "creadores",
      "origen",
      "quienes somos",
      "quiénes somos",
      "francis",
      "criss",
      "soycriss",
      "donar",
      "apoyar",
      "github",
      "acerca",
      "software libre",
    ];
    if (aboutKeywords.some((kw) => kw.includes(query) || query.includes(kw))) {
      set.add("About");
    }

    for (const item of SETTING_ITEMS) {
      const title = t(item.titleKey).toLowerCase();
      const desc = item.descKey ? t(item.descKey).toLowerCase() : "";
      if (title.includes(query) || desc.includes(query)) {
        set.add(item.tabId);
      }
    }

    return set;
  }, [searchQuery, t]);

  const isTabVisible = (tabId: SettingsTabId) => {
    if (!matchingTabIds) return true;
    return matchingTabIds.has(tabId);
  };

  return (
    <div className="w-full min-h-full flex flex-col p-4 md:p-8 bg-[#121214] text-[#f5ede2] font-manrope selection:bg-[#d4a373] selection:text-[#121214]">
      {/* 1. Modern & Clean User Profile Hero */}
      <div className="relative w-full rounded-2xl bg-gradient-to-br from-[#1b1b1d] via-[#17171a] to-[#121214] border border-white/[0.08] shadow-[0_16px_40px_rgba(0,0,0,0.7)] p-6 md:p-8 overflow-hidden mb-6 group">
        {/* Profile Custom Banner Background (if set) */}
        {user?.bannerUrl ? (
          <img
            src={user.bannerUrl}
            alt="Banner de perfil"
            className="absolute inset-0 w-full h-full object-cover transition-opacity duration-700 pointer-events-none"
          />
        ) : null}
        {/* Dark Gradient Veil for Readability */}
        <div
          className={`absolute inset-0 pointer-events-none ${
            user?.bannerUrl
              ? "bg-gradient-to-t from-[#121214] via-[#121214]/85 to-[#121214]/50 backdrop-blur-[1.5px]"
              : ""
          }`}
        />

        {/* Subtle Ambient Glow */}
        <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full bg-[var(--accent-primary,#00f59b)]/10 blur-[80px] pointer-events-none" />
        <div className="absolute left-1/3 -bottom-20 w-72 h-72 rounded-full bg-[var(--accent-secondary,#39ffb4)]/10 blur-[70px] pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Left: Avatar & Identity */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div className="relative group/avatar shrink-0">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full p-1 bg-gradient-to-tr from-[var(--accent-primary,#00f59b)] via-[var(--accent-secondary,#39ffb4)] to-[var(--accent-tertiary,#8effd4)] shadow-[0_0_24px_var(--theme-glow-sm,rgba(0,245,155,0.35))] flex items-center justify-center">
                <div className="w-full h-full rounded-full overflow-hidden bg-[#0e0e10] flex items-center justify-center relative">
                  <UserAvatar user={user ?? null} size={88} className="w-full h-full object-cover" />

                  {/* Quick Photo Upload Trigger */}
                  <button
                    type="button"
                    onClick={() => setIsEditingProfile(true)}
                    className="absolute inset-0 bg-black/60 opacity-0 group-hover/avatar:opacity-100 flex flex-col items-center justify-center gap-1 text-[var(--accent-primary,#00f59b)] transition-opacity duration-200 cursor-pointer"
                    title="Cambiar foto de perfil"
                  >
                    <CameraLine size={20} />
                    <span className="text-[9px] font-bold text-white uppercase">Foto</span>
                  </button>
                </div>
              </div>

              <div className="absolute -bottom-1 -right-1 px-2 py-0.5 rounded-full bg-[#201f21] border border-[var(--accent-primary,#00f59b)]/40 text-[var(--accent-primary,#00f59b)] font-mono text-[9.5px] shadow-lg flex items-center gap-1 select-none">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary,#00f59b)] animate-pulse" />
                <span>Hi-Fi</span>
              </div>
            </div>

            <div className="flex flex-col gap-1 max-w-xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-garamond text-2xl sm:text-3xl font-bold text-[#f5ede2] tracking-tight">
                  {displayName}
                </h1>
                <span className="font-mono text-xs text-[var(--accent-primary,#00f59b)] bg-[#201f21] border border-white/[0.06] px-2 py-0.5 rounded">
                  {handle}
                </span>
                <div className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--accent-primary,#00f59b)]/15 border border-[var(--accent-primary,#00f59b)]/30 text-[var(--accent-primary,#00f59b)] text-[10.5px] font-bold uppercase tracking-wider">
                  <ShieldLine size={13} />
                  <span>{status === "authenticated" ? "Cuenta Supabase Activa" : "Modo Local"}</span>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-white/80 leading-relaxed mt-1">
                {userBio}
              </p>

              <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-white/50">
                <span className="flex items-center gap-1.5 text-[var(--accent-secondary,#39ffb4)]">
                  <CloudLine size={13} />
                  {status === "authenticated" ? "Sincronizado con Supabase" : "Guardado en este equipo"}
                </span>
                <span>•</span>
                <span className="text-[var(--accent-primary,#00f59b)]">
                  Sonido Alta Fidelidad
                </span>
              </div>
            </div>
          </div>

          {/* Right: Quick Actions */}
          <div className="flex flex-wrap sm:flex-nowrap lg:flex-col gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsEditingProfile(true)}
              className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent-primary,#00f59b)] text-[var(--btn-primary-text,#05120a)] font-bold text-xs hover:brightness-110 active:scale-95 transition-all shadow-[0_0_18px_var(--theme-glow-sm,rgba(0,245,155,0.4))] cursor-pointer"
            >
              <Edit2Line size={15} />
              <span>Editar Perfil & Foto</span>
            </button>
            <button
              type="button"
              onClick={() => setIsEditingProfile(true)}
              className="flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-white/90 font-medium text-xs transition-all cursor-pointer"
              title="Cambiar imagen de banner"
            >
              <PicLine size={15} />
              <span>{user?.bannerUrl ? "Cambiar Banner" : "Elegir Banner"}</span>
            </button>
            {status === "authenticated" ? (
              <button
                type="button"
                onClick={async () => {
                  await logout();
                }}
                className="flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-white/[0.04] hover:bg-red-500/15 border border-white/[0.08] hover:border-red-500/30 text-white/80 hover:text-red-400 font-medium text-xs transition-all cursor-pointer"
              >
                <ExitLine size={15} />
                <span>Cerrar Sesión</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-white/80 font-medium text-xs transition-all cursor-pointer"
              >
                <User size={15} />
                <span>Iniciar Sesión / Nube</span>
              </button>
            )}
          </div>
        </div>

        {/* Real & Useful Metrics Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mt-6 pt-5 border-t border-white/[0.06] bg-[#0e0e10]/60 rounded-xl p-3 sm:p-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#201f21] border border-white/[0.06] flex items-center justify-center text-[var(--accent-primary,#00f59b)]">
              <MusicNote size={18} />
            </div>
            <div className="flex flex-col">
              <span className="font-garamond text-lg sm:text-xl font-bold text-[#f5ede2] leading-none">
                {totalTracks.toLocaleString()}
              </span>
              <span className="text-[10px] sm:text-[11px] text-white/50 uppercase tracking-wider mt-1">
                Pistas Guardadas
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#201f21] border border-white/[0.06] flex items-center justify-center text-[#ff4d6d]">
              <HeartFill size={18} />
            </div>
            <div className="flex flex-col">
              <span className="font-garamond text-lg sm:text-xl font-bold text-[#f5ede2] leading-none">
                {likedCount.toLocaleString()}
              </span>
              <span className="text-[10px] sm:text-[11px] text-white/50 uppercase tracking-wider mt-1">
                Canciones Favoritas
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#201f21] border border-white/[0.06] flex items-center justify-center text-[var(--accent-secondary,#39ffb4)]">
              <PlaylistFill size={18} />
            </div>
            <div className="flex flex-col">
              <span className="font-garamond text-lg sm:text-xl font-bold text-[#f5ede2] leading-none">
                {playlistsCount.toLocaleString()}
              </span>
              <span className="text-[10px] sm:text-[11px] text-white/50 uppercase tracking-wider mt-1">
                Listas Creadas
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#201f21] border border-white/[0.06] flex items-center justify-center text-[var(--accent-primary,#00f59b)]">
              <CloudLine size={18} />
            </div>
            <div className="flex flex-col">
              <span className="font-garamond text-lg sm:text-xl font-bold text-[var(--accent-primary,#00f59b)] leading-none">
                {status === "authenticated" ? "Sincronizado" : "Local"}
              </span>
              <span className="text-[10px] sm:text-[11px] text-white/50 uppercase tracking-wider mt-1">
                Estado de Colección
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search2Line className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--accent-primary,#00f59b)] text-sm pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar entre los ajustes, atajos o temas..."
            className="w-full h-10 pl-10 pr-9 rounded-xl bg-[#1b1b1d] border border-white/[0.08] focus:border-[var(--accent-primary,#00f59b)] text-xs text-[#f5ede2] placeholder-white/40 outline-none transition-all shadow-inner"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white cursor-pointer"
            >
              <CloseCircleFill size={15} />
            </button>
          )}
        </div>
      </div>

      {/* 3. Attractive 2-Column Layout (Sidebar Navigator + Content Canvas) */}
      <div className="flex flex-col lg:flex-row items-start gap-6 flex-1">
        {/* Navigation Rail / Sidebar */}
        <aside className="w-full lg:w-[250px] shrink-0 rounded-2xl bg-[#17171a] border border-white/[0.07] p-3 shadow-xl">
          <div className="flex flex-col gap-4">
            {TAB_CATEGORIES.map((cat) => {
              const visibleCategoryTabs = cat.tabs.filter(isTabVisible);
              if (visibleCategoryTabs.length === 0) return null;

              return (
                <div key={cat.title} className="flex flex-col gap-1">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-white/40 px-3 py-1 font-semibold">
                    {cat.title}
                  </span>
                  {visibleCategoryTabs.map((tabId) => {
                    const Icon = TAB_ICONS[tabId];
                    const isActive = activeTab === tabId;
                    return (
                      <button
                        key={tabId}
                        type="button"
                        onClick={() => setActiveTab(tabId)}
                        className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer text-left ${
                          isActive
                            ? "bg-[var(--accent-primary,#00f59b)] text-[var(--btn-primary-text,#05120a)] shadow-[0_0_16px_var(--theme-glow-sm,rgba(0,245,155,0.35))]"
                            : "text-white/70 hover:text-[#f5ede2] hover:bg-white/[0.04]"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon size={16} className={isActive ? "text-[var(--btn-primary-text,#05120a)]" : "text-[var(--accent-primary,#00f59b)]"} />
                          <span className="truncate">{tabLabels[tabId]}</span>
                        </div>
                        {isActive && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[var(--btn-primary-text,#05120a)] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </aside>

        {/* Content Pane */}
        <main className="flex-1 w-full rounded-2xl bg-[#17171a] border border-white/[0.07] p-5 sm:p-7 shadow-xl relative overflow-hidden">
          {/* Header of Active Tab */}
          <div className="pb-5 mb-6 border-b border-white/[0.06] flex items-center justify-between">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--accent-primary,#00f59b)] font-semibold">
                Ajustes de SpoPlayer
              </span>
              <h2 className="font-garamond text-2xl sm:text-3xl font-bold text-[#f5ede2] mt-0.5">
                {tabLabels[activeTab]}
              </h2>
              <p className="text-xs sm:text-sm text-white/50 mt-1 max-w-2xl leading-relaxed">
                {tabDescriptions[activeTab]}
              </p>
            </div>
          </div>

          {/* Active Tab Body */}
          <div className="min-h-[350px]">
            {activeTab === "Account" && (
              <div className="space-y-6">
                {/* Account Card */}
                <div className="p-5 rounded-xl bg-[#121214] border border-white/[0.06] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <UserAvatar user={user ?? null} size={54} />
                    <div>
                      <h3 className="font-semibold text-base text-[#f5ede2]">{displayName}</h3>
                      <p className="text-xs text-white/50">{user?.email || "Sin correo electrónico (Uso local)"}</p>
                      <span className="inline-flex items-center gap-1 mt-1 text-[11px] text-[var(--accent-primary,#00f59b)] font-medium">
                        ● {status === "authenticated" ? "Conectado y sincronizado con la nube" : "Modo offline local"}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsEditingProfile(true)}
                      className="px-4 py-2 rounded-lg bg-[var(--accent-primary,#00f59b)]/15 border border-[var(--accent-primary,#00f59b)]/40 text-[var(--accent-primary,#00f59b)] hover:bg-[var(--accent-primary,#00f59b)] hover:text-[var(--btn-primary-text,#05120a)] text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <Edit2Line size={14} />
                      <span>Editar Perfil & Foto</span>
                    </button>
                    {status !== "authenticated" && (
                      <button
                        type="button"
                        onClick={() => navigate("/login")}
                        className="px-4 py-2 rounded-lg bg-[var(--accent-primary,#00f59b)] text-[var(--btn-primary-text,#05120a)] text-xs font-bold hover:brightness-110 active:scale-95 transition-all shadow-md cursor-pointer"
                      >
                        Iniciar Sesión en la Nube
                      </button>
                    )}
                  </div>
                </div>

                {/* Info Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-[#121214] border border-white/[0.06]">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-white/80 mb-2">
                      Sincronización de tu Música
                    </h4>
                    <p className="text-xs text-white/50 leading-relaxed">
                      Tus canciones favoritas, playlists creadas y configuraciones se guardan de forma segura y se sincronizan automáticamente con tu cuenta al tener conexión a internet.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#121214] border border-white/[0.06]">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-white/80 mb-2">
                      Seguridad de la Cuenta
                    </h4>
                    <p className="text-xs text-white/50 leading-relaxed mb-3">
                      Tu sesión está protegida con cifrado seguro. Puedes cerrar sesión en cualquier momento para usar el reproductor únicamente en modo local.
                    </p>
                    {status === "authenticated" && (
                      <button
                        type="button"
                        onClick={() => logout()}
                        className="px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 text-xs font-medium transition-all cursor-pointer"
                      >
                        Cerrar Sesión Activa
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "Playback" && <PlaybackTab searchQuery={searchQuery} />}
            {activeTab === "Audio" && <AudioTab searchQuery={searchQuery} />}
            {activeTab === "Appearance" && <AppearanceTab searchQuery={searchQuery} />}
            {activeTab === "Customization" && <CustomizationTab searchQuery={searchQuery} />}
            {activeTab === "Overlay" && <OverlayTab searchQuery={searchQuery} />}
            {activeTab === "Shortcuts" && <ShortcutsTab searchQuery={searchQuery} />}
            {activeTab === "Storage" && <StorageTab searchQuery={searchQuery} />}
            {activeTab === "About" && <AboutTab searchQuery={searchQuery} />}
          </div>
        </main>
      </div>

      {/* Code IA Studio Footer */}
      <footer className="mt-6 rounded-2xl border border-white/[0.06] bg-[#0e1118]/90 px-5 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
          <span className="inline-flex items-center gap-1.5 font-bold text-white tracking-tight">
            <span>Code</span>
            <span className="rounded border border-indigo-400/50 bg-[#0d1326] px-1.5 py-0.5 text-[10px] font-extrabold text-cyan-300">
              IA
            </span>
          </span>
          <span className="text-white/25 hidden sm:inline">•</span>
          <span className="text-white/60">
            Tu experiencia al volante, la IA en el acelerador.
          </span>
        </div>

        <div className="flex items-center gap-3 text-[11px] font-mono text-white/45">
          <span>© 2026 Code IA · Software libre, hecho para durar.</span>
          {activeTab !== "About" && (
            <button
              type="button"
              onClick={() => setActiveTab("About")}
              className="text-cyan-300 hover:text-cyan-200 underline underline-offset-2 bg-transparent border-0 p-0 cursor-pointer font-sans font-medium"
            >
              ¿Quiénes somos?
            </button>
          )}
        </div>
      </footer>

      {/* Dedicated High-End Profile & Banner Editor Modal */}
      <EditProfileModal
        open={isEditingProfile}
        onClose={() => setIsEditingProfile(false)}
      />
    </div>
  );
}
