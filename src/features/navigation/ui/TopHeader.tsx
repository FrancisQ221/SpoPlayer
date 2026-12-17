import { useNavigate } from "react-router-dom";
import { ChartBarLine, Search3Fill, MoonLine, SparklesLine, WaveLine, Refresh2Line } from "@mingcute/react";
import { AltArrowLeft, AltArrowRight } from "@solar-icons/react";
import { UserAvatar, useToast } from "@/shared/ui";
import DropdownMenu from "@/shared/ui/DropdownMenu";
import { applySessionProfile } from "@/features/settings/lib/sessionPresets";
import { useTranslation } from "@/languages";
import type { PublicUser } from "@/shared/contracts/auth";

export interface TopHeaderProps {
  searchOpen: boolean;
  onSearchToggle: () => void;
  onOpenStats: () => void;
  pathname: string;
  user: PublicUser | null | undefined;
  displayName: string;
}

/**
 * Top studio header bar with history navigation, quick search trigger,
 * listening stats button, and profile/settings entry.
 */
export default function TopHeader({
  searchOpen,
  onSearchToggle,
  onOpenStats,
  pathname,
  user,
  displayName,
}: TopHeaderProps) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { toast } = useToast();

  return (
    <header className="spoplayer-top-header shrink-0 h-[52px] z-30 flex items-center justify-between px-4 bg-[var(--surface-header,rgba(19,19,21,0.9))] backdrop-blur-xl border-b border-[var(--theme-border,rgba(255,255,255,0.06))] shadow-[0_1px_8px_rgba(0,0,0,0.22)] select-none transition-colors duration-300">
      {/* Left: Window History Navigation Buttons */}
      <div className="flex items-center gap-1.5" data-window-drag>
        <button
          type="button"
          onClick={() => {
            if (window.history.length > 1) navigate(-1);
          }}
          className="w-7 h-7 rounded-full bg-[var(--surface-pill,rgba(255,255,255,0.04))] hover:bg-[var(--theme-glow-sm,rgba(255,255,255,0.08))] text-text-secondary hover:text-text-primary flex items-center justify-center transition-all cursor-pointer border border-[var(--theme-border,rgba(255,255,255,0.06))] active:scale-95"
          title="Atrás"
        >
          <AltArrowLeft className="w-4 h-4 text-text-secondary" />
        </button>
        <button
          type="button"
          onClick={() => navigate(1)}
          className="w-7 h-7 rounded-full bg-[var(--surface-pill,rgba(255,255,255,0.04))] hover:bg-[var(--theme-glow-sm,rgba(255,255,255,0.08))] text-text-secondary hover:text-text-primary flex items-center justify-center transition-all cursor-pointer border border-[var(--theme-border,rgba(255,255,255,0.06))] active:scale-95"
          title="Adelante"
        >
          <AltArrowRight className="w-4 h-4 text-text-secondary" />
        </button>
      </div>

      {/* Center: Search pill */}
      {!searchOpen && (
        <div className="flex-1 max-w-md mx-4">
          <button
            type="button"
            onClick={onSearchToggle}
            className="spoplayer-search-pill w-full flex items-center gap-2.5 h-[36px] px-3.5 rounded-lg bg-[var(--surface-pill,#0e0e10)] hover:bg-[var(--surface-card,#1b1b1d)] border border-[var(--theme-border,#2a2a30)] hover:border-[var(--accent-primary,#d4a373)]/60 transition-all shadow-inner cursor-pointer group text-left"
            title={
              t("settings.shortcuts.search_desc") ||
              "Buscar canciones, artistas o álbumes (Ctrl + K)"
            }
          >
            <Search3Fill className="w-[15px] h-[15px] text-[var(--accent-primary,#d4a373)] group-hover:scale-110 transition-transform shrink-0" />
            <span className="text-[12.5px] font-medium text-text-secondary group-hover:text-text-primary transition-colors select-none flex-1 truncate font-sans">
              {t("library.search_music")
                ? `${t("library.search_music")}...`
                : "¿Qué quieres escuchar? / Buscar vinilos, artistas..."}
            </span>
            <span className="inline-flex items-center text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-white/[0.06] text-[var(--accent-primary,#d4a373)] border border-[var(--accent-primary,#d4a373)]/25 select-none">
              Ctrl K
            </span>
          </button>
        </div>
      )}

      {/* Right: Ambientes, Stats & Profile Button with Settings */}
      <div className="flex items-center gap-2.5 pr-[148px]">
        <DropdownMenu
          side="bottom"
          align="end"
          trigger={
            <button
              type="button"
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full bg-[var(--surface-pill,rgba(255,255,255,0.04))] hover:bg-[var(--theme-glow-sm,rgba(255,255,255,0.08))] text-text-secondary hover:text-[var(--accent-primary,#00f59b)] transition-all cursor-pointer border border-[var(--theme-border,rgba(255,255,255,0.08))] active:scale-95 text-[11.5px] font-medium"
              title="Perfiles rápidos de sesión (Ambientes 1-clic)"
            >
              <SparklesLine className="w-3.5 h-3.5 text-[var(--accent-primary,#00f59b)] shrink-0" />
              <span className="hidden md:inline">Ambientes</span>
            </button>
          }
          items={[
            {
              id: "session-night",
              icon: <MoonLine size={15} />,
              label: "Modo Noche (OLED · 30m · Cálido)",
              onClick: () => {
                const p = applySessionProfile("night");
                toast(`${p.label} activado`, "success", { description: p.description });
              },
            },
            {
              id: "session-focus",
              icon: <WaveLine size={15} />,
              label: "Modo Enfoque (Compacto · Ligero)",
              onClick: () => {
                const p = applySessionProfile("focus");
                toast(`${p.label} activado`, "success", { description: p.description });
              },
            },
            {
              id: "session-studio",
              icon: <SparklesLine size={15} />,
              label: "Estudio Hi-Fi (EQ · Audio 3D)",
              onClick: () => {
                const p = applySessionProfile("studio");
                toast(`${p.label} activado`, "success", { description: p.description });
              },
            },
            {
              id: "session-normal",
              icon: <Refresh2Line size={15} />,
              label: "Restaurar Normal",
              onClick: () => {
                const p = applySessionProfile("normal");
                toast("Perfil normal restaurado", "info", { description: p.description });
              },
            },
          ]}
        />

        <button
          type="button"
          onClick={onOpenStats}
          className="w-8 h-8 rounded-full bg-[var(--surface-pill,rgba(255,255,255,0.04))] hover:bg-[var(--theme-glow-sm,rgba(255,255,255,0.08))] text-text-secondary hover:text-[var(--accent-primary,#d4a373)] flex items-center justify-center transition-all cursor-pointer border border-[var(--theme-border,rgba(255,255,255,0.06))] active:scale-95"
          title="Estadísticas de Escucha"
        >
          <ChartBarLine className="w-4 h-4 text-text-secondary" />
        </button>

        <button
          type="button"
          onClick={() => {
            if (pathname === "/settings") {
              if (window.history.length > 1) navigate(-1);
              else navigate("/");
            } else {
              navigate("/settings");
            }
          }}
          className={`flex items-center gap-2 px-2.5 py-1 rounded-full border transition-all cursor-pointer group select-none active:scale-95 ${
            pathname === "/settings"
              ? "bg-[var(--accent-primary,#d4a373)]/20 border-[var(--accent-primary,#d4a373)] shadow-[0_0_14px_var(--theme-glow,rgba(212,163,115,0.4))]"
              : "bg-[var(--surface-pill,#1b1b1d)] hover:bg-[var(--surface-card,#201f21)] border-[var(--theme-border,rgba(255,255,255,0.08))] hover:border-[var(--accent-primary,#d4a373)]/50 shadow-sm"
          }`}
          title={`${displayName} — ${t("common.sidebar.settings") || "Ajustes & Perfil"}`}
        >
          <div className="relative">
            <UserAvatar user={user ?? null} size={24} />
            <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-[var(--accent-primary,#d4a373)] border border-[#131315] animate-pulse" />
          </div>
          <div className="hidden sm:flex flex-col text-left">
            <span className="text-[12px] font-semibold text-text-primary leading-tight font-sans truncate max-w-[160px]">
              {displayName}
            </span>
            <span className="text-[9px] font-mono text-[var(--accent-primary,#d4a373)] leading-tight uppercase tracking-wider">
              Hi-Fi Master
            </span>
          </div>
        </button>
      </div>
    </header>
  );
}
